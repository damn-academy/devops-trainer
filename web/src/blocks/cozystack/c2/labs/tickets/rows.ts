// The tickets of C2-DESIGN «Лабораторная «Десять обращений»» (ten, and two
// more on addresses and domains, r03 ЭКС/37) and the OVN alert, each a builder over the names of one variant (kit.ts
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
// 10 nats      golden 07: disabledPackages and the deleted Package; the customer's NATS runs on, out of the API;
//              stand-c2-2026-12-30/02: a Package made by hand is adopted by the platform release
// 12 address   stand-recheck-2026-12-24/04: services.loadbalancers "0" refuses the LoadBalancer of external: true
// 13 domain    transcripts/02: the namespace label namespace.cozystack.io/ingress names the publishing tenant
// 11 ovn       packages/system/monitoring-agents/alerts/kubeovn-plunger.yaml:10–16 (OVNMemberNotConnected), escalated
//              to the platform administrator who runs the platform's network (course C3); the label db is nb or sb
//              (internal/controller/kubeovnplunger/kubeovn_plunger.go:124–125)
// The customer texts name no command and no cause, and they are worded from
// the customer's side, not as the first column of the table of lesson
// ten-tickets (review round 29.12.2026, МЕТ-16/1): the learner finds the cause
// by the method of lesson 1 of module 11, and the table stays a reference of
// methods. Each ticket has a second hint (`answer`) that names where the cause
// shows, without a command (МЕТ-9/1). A wrong path that cannot be undone (the
// customer's data deleted) says so and how to start the queue again (ПРА-11/2).

import { bi, pluralRu, type Bi } from '../../../../../core/i18n';
import type { CozyFacts, LabSetup, PrepareStep, TypedFact } from '../../../../../engine/cozystack-kw/lab-types';
import { quotaNumber } from '../../../../../engine/cozystack-kw/facts-c2';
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
  s.until(bi(`приложение ${name} становится готовым`, `waiting for the application ${name} to become Ready`), async () => condOf(await getJson(s, `${plural}.apps.cozystack.io`, '-n', ns, name), 'Ready') === 'True', timeout);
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
/** A RoleBinding typed by hand since `since`: `configured` changed one of the chart's, `created` made a new one. */
const handRoleBinding = (c: CozyFacts, since: number, verb: 'created' | 'configured') => typedSince(c, since).some((x) => new RegExp(`rolebinding\\.rbac\\.authorization\\.k8s\\.io/\\S+ ${verb}`).test(x.out));
/** Told after a wrong path that cannot be undone: the ticket will not close any more (ПРА-11/2). */
const LOST = bi(' На настоящей платформе данные клиента уже не вернуть. Чтобы решить обращение ещё раз, нажмите «Начать открытое обращение заново»: тренажёр подготовит его снова, а закрытые обращения останутся закрытыми.', ' On a real platform the customer’s data could not be brought back. To solve the ticket again, press “Restart the open ticket”: the trainer prepares it once more, and the closed tickets stay closed.');
const lost = (b: Bi): Bi => bi(b.ru + LOST.ru, b.en + LOST.en);

// ── 1. «Не могу создать тенант для подрядчика» ──

export interface AccessNames { id: string; ns: string; customer: Bi; user: string; email: string; child: string }
export function accessTicket(n: AccessNames): TicketDef {
  const admin = `${n.ns}-admin`, superAdmin = `${n.ns}-super-admin`;
  const file = `${n.child}.yaml`;
  return {
    row: 1, id: n.id, goldens: ['transcripts/09-access-levels.txt', 'stand-c2-2026-12-24/02-access-groups.txt', 'stand-c2-2026-12-24/09-keycloak-onboarding.txt'],
    touches: [n.ns, 'cozy-keycloak'],
    title: bi('«Заказ для подрядчика возвращается с запретом»', '“My order for the contractor comes back forbidden”'),
    message: bi(
      `Пишет \`${n.user}\` (${n.email}) из ${n.customer.ru}: «К нам выходит подрядчик, и для его сервисов я подготовил отдельное место, \`${n.child}\`; заказ лежит в \`${file}\`. Когда я применяю заказ, платформа отвечает запретом, хотя в нашем тенанте я администратор. Руководитель согласен, чтобы дальше я сам вёл наше дерево тенантов». В списке «Работать как» есть \`${n.user}\`: от его имени можно повторить то, что он делал.`,
      `\`${n.user}\` (${n.email}) from ${n.customer.en} writes: “A contractor is joining us, and I prepared a separate place for their services, \`${n.child}\`; the order is in \`${file}\`. When I apply the order, the platform answers that it is forbidden, although I am an administrator in our tenant. Our manager agrees that from now on I should run our tenant tree myself.” \`${n.user}\` is in the “Act as” list: you can act as him and repeat what he did.`,
    ),
    files: { [file]: tenantYaml(n.ns, n.child, '  resourceQuotas:\n    cpu: "1"\n    memory: 2Gi\n    storage: 10Gi\n') },
    prepare: {
      prepare: [...keycloakFor(n.ns), realmUser(n.user, n.email, [admin]), { wait: { args: ['keycloakrealmusers', '-n', 'cozy-keycloak'], match: `^${n.user}\\s+OK`, timeoutSec: 300 } }],
    },
    read: (c, since) => {
      const t = typedSince(c, since);
      // The level's answer: can-i with his group answered no, or his own request was refused for tenants. Without
      // --as-group the API server knows none of his Keycloak groups, so «no» says nothing of his level (r04 f5/2).
      const canI = (c.accessChecks ?? []).some((a) => a.at >= since && !a.allowed && /^tenants?(\.apps\.cozystack\.io)?$/.test(a.resource) && a.verb === 'create' && a.groups.includes(admin));
      return canI || t.some((x) => x.who === `kc:${n.user}` && /forbidden/i.test(x.out) && /"tenants"/.test(x.out));
    },
    // The customer asked that the user manage the tree himself: the level that creates tenants, in his own tenant.
    fixed: (c) => groupsOf(c, n.user).includes(superAdmin) && !aboveGroups(groupsOf(c, n.user), n.ns).length,
    why: (c, since) => {
      if (aboveGroups(groupsOf(c, n.user), n.ns).length) return bi(`Группа \`${aboveGroups(groupsOf(c, n.user), n.ns)[0]}\` действует во всём тенанте над тенантом клиента, поэтому \`${n.user}\` получил бы права на чужие тенанты компании. Клиент согласился только на управление своим деревом.`, `The group \`${aboveGroups(groupsOf(c, n.user), n.ns)[0]}\` applies in the whole tenant above the customer’s tenant, so \`${n.user}\` would get permissions in other tenants of the company. The customer agreed only to managing its own tree.`);
      if (groupsOf(c, n.user).includes(superAdmin)) return undefined;
      // packages/apps/tenant/templates/tenant.yaml draws only the chart's own RoleBindings, and drift detection is off
      // on the HelmRelease (pkg/config/config.go:95): a new RoleBinding is left alone, a changed chart one is put back.
      if (handRoleBinding(c, since, 'configured')) return bi('RoleBinding из чарта тенанта, изменённый вручную, Helm вернёт к шаблону чарта при следующем обновлении релиза тенанта. Доступ выдают через группы Keycloak.', 'A RoleBinding of the tenant chart changed by hand is put back to the chart’s template by Helm at the next upgrade of the tenant’s release. Access is granted through Keycloak groups.');
      if (handRoleBinding(c, since, 'created')) return bi('Новый RoleBinding, созданный вручную, Helm не тронет, но такой доступ идёт мимо групп Keycloak: его не видно в группах пользователя, он не действует в дочерних тенантах и останется, когда человека отключат. Доступ выдают через группы Keycloak.', 'Helm leaves a new RoleBinding made by hand alone, but such access goes around the Keycloak groups: it is not seen in the user’s groups, it does not apply in child tenants, and it stays when the person is offboarded. Access is granted with Keycloak groups.');
      return undefined;
    },
    goal: bi(`Найдено, чего не хватает уровню \`${n.user}\`, и он получил в своём тенанте уровень, с которого создают тенанты`, `You found what \`${n.user}\`’s level lacks, and he got the level that creates tenants in his own tenant`),
    hint: bi('Метод разбора начинается с вопроса, кто и что делал. Здесь клиент получает отказ на заказ, поэтому сравните его уровень доступа с тем, что этот уровень разрешает.', 'The method starts with who did what. Here the customer is refused an order, so compare his access level with what that level allows.'),
    answer: bi(`Спросите API-сервер, разрешено ли создавать тенанты в \`${n.ns}\`, от имени \`${n.user}\` вместе с его группой \`${admin}\`: без группы API-сервер не знает его уровня. Затем сравните с ответом для группы \`${superAdmin}\`.`, `Ask the API server whether creating tenants in \`${n.ns}\` is allowed, as \`${n.user}\` together with his group \`${admin}\`: without the group the API server does not know his level. Then compare with the answer for the group \`${superAdmin}\`.`),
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
  // The other children keep the quota they were given: room is not taken from another team (r05 ПРА-5/1 for the tickets).
  const kidShrunk = (c: CozyFacts) => n.kids.find((k) => { const x = c.tenants.find((t) => t.namespace === `${n.parentNs}-${k.name}`); return !!x && cores(x.quotas.cpu) < cores(k.cpu); });
  // The customer asked for its size: a smaller order is not the platform team's to choose (r05 ПРА-5/8).
  const childOf = (c: CozyFacts) => c.tenants.find((x) => x.namespace === `${n.parentNs}-${n.child}`);
  // The remainder as cozystack-api computes it from the state, so a right number counts before the refusal and
  // whatever snapshot of the facts the field holds (p35 Рафаэль: a right «1» was refused with «does not fit»).
  // pkg/registry/apps/application/quota.go:160–199 (v1.8.0): the parent's declared cpu, minus what the other child
  // tenants that draw from it declared, minus the usage of its pool (`limits.cpu`, usageKey, the largest of the
  // ResourceQuotas of its namespace); the children here declare cpu, so the pool is the parent's own namespace.
  const remainderNow = (c: CozyFacts): number | undefined => {
    const parent = c.tenants.find((x) => x.namespace === n.parentNs);
    if (!parent?.quotas.cpu) return undefined;
    const given = c.tenants.filter((x) => x.parentNs === n.parentNs && x.namespace !== `${n.parentNs}-${n.child}` && x.quotas.cpu).reduce((sum, x) => sum + cores(x.quotas.cpu), 0);
    const used = Math.max(cores(parent.quotaUsed?.['limits.cpu'] ?? 0) || 0, cores(parent.allocatedUsed?.['limits.cpu'] ?? 0) || 0);
    return cores(parent.quotas.cpu) - given - used;
  };
  const rightRemainder = (c: CozyFacts, v: string) => {
    const x = cores(v.replace(',', '.'));
    if (!Number.isFinite(x)) return false;
    const r = remainderNow(c);
    return (r !== undefined && Math.abs(r - x) < 1e-6) || remainders(c).some((y) => Math.abs(y - x) < 1e-6);
  };
  return {
    row: 2, id: n.id, goldens: ['stand-c2-2026-12-24/01-tenant-tree-quotas.txt', 'stand-luks-2026-12-24/07-toobig-quota-refusal.txt'],
    touches: [n.parentNs],
    title: bi('«Стенд для тестировщиков не помещается, а процессоров у нас хватает»', '“The testers’ environment does not fit, though we have enough CPUs”'),
    message: bi(
      `${n.who.ru} пишут: «Тестировщикам нужен свой тенант \`${n.child}\` на ${n.childCpu}\u00a0процессора, заказ лежит в \`${file}\`. Платформа его отклоняет, хотя по нашим подсчётам процессоров у команды хватает, а работают пока только стенды ${n.kids.map((k) => `\`${k.name}\``).join(' и ')}. Сколько нам на самом деле осталось? Стенд нужен такого размера, а меньший нам не подойдёт».`,
      `${n.who.en} writes: “Our testers need a tenant of their own, \`${n.child}\`, with ${n.childCpu} CPUs; the order is in \`${file}\`. The platform rejects it, although by our count the team has enough CPUs, and only the environments ${n.kids.map((k) => `\`${k.name}\``).join(' and ')} run so far. How much do we really have left? We need an environment of that size; a smaller one will not do.”`,
    ),
    files: { [file]: tenantYaml(n.parentNs, n.child, `  resourceQuotas:\n    cpu: "${n.childCpu}"\n    memory: 2Gi\n    storage: 10Gi\n`) },
    prepare: { prepare: n.kids.map((k) => tenantYaml(n.parentNs, k.name, `  resourceQuotas:\n    cpu: "${k.cpu}"\n    memory: 1Gi\n    storage: 5Gi\n`)) },
    blocks: [field(key, bi('Сколько процессоров осталось у тенанта для новых дочерних тенантов?', 'How many CPUs does the tenant have left for new child tenants?'), {
      placeholder: '0',
      accept: (v, f) => !!f && rightRemainder(f.c, v),
      right: bi('Это остаток квоты родителя: его квота минус то, что уже отдано другим дочерним тенантам, и то, что занимают его собственные приложения. Тот же остаток называет отказ на заказ клиента после слов «the remaining».', 'It is the remainder of the parent’s quota: its quota minus what is already given to other child tenants and what its own applications take. The refusal of the customer’s order names the same remainder after the words “the remaining”.'),
      wrong: (_v, f) => (f && remainders(f.c).length ? bi('Сообщение отказа называет остаток прямо: перечитайте, что идёт после слов «the remaining».', 'The refusal names the remainder outright: read again what comes after “the remaining”.') : bi('Остаток считают от квоты родителя: из неё вычитают квоты других дочерних тенантов и то, что занимают собственные приложения родителя. Проще всего его назовёт отказ на заказ клиента, если прочесть его целиком.', 'The remainder is counted from the parent’s quota: the quotas of the other child tenants and what the parent’s own applications take are subtracted from it. The refusal of the customer’s order names it most simply, if you read it in full.')),
    })],
    labOnly: () => filled(key),
    // The refusal read, or the right remainder in the lab's field: either shows the three terms were understood.
    read: (c, since) => saw(c, since, refusal) || filled(key),
    fixed: (c) => { const x = childOf(c); return kidsThere(c) && !kidShrunk(c) && fairTree(c) && !!x && x.ready && cores(x.quotas.cpu) >= cores(n.childCpu); },
    why: (c) => {
      if (!kidsThere(c)) return bi('Удалён один из дочерних тенантов, между которыми уже распределена квота. Это тенант другой команды с её приложениями: место для нового тенанта так не освобождают без согласия его владельцев.', 'One of the child tenants that already share the quota was deleted. It is another team’s tenant with its applications: room for a new tenant is not freed that way without its owners’ consent.');
      const k = kidShrunk(c);
      if (k) return bi(`Квоту стенда \`${k.name}\` уменьшили, чтобы освободить место. Это стенд той же команды, который работает, и его квоту без согласия владельцев не забирают: место дают из пула тенанта над родителем.`, `The quota of the environment \`${k.name}\` was shrunk to free room. It is a running environment of the same team, and its quota is not taken without its owners’ consent: room comes from the pool of the tenant above the parent.`);
      if (!fairTree(c)) return bi('Сумма квот дочерних тенантов одного из тенантов больше его собственной квоты. Так бывает, если уменьшить квоту родителя после того, как дочерние тенанты получили свои квоты.', 'The child tenants of one tenant hold more quota than the tenant itself. This happens when a parent’s quota is reduced after its child tenants got theirs.');
      const x = childOf(c);
      if (x && cores(x.quotas.cpu) < cores(n.childCpu)) return bi(`Тенант \`${n.child}\` создан на ${x.quotas.cpu}\u00a0${pluralRu(Number(x.quotas.cpu), ['процессор', 'процессора', 'процессоров'])}, а клиент просил ${n.childCpu}. Уменьшать заказ клиента без его согласия платформенная команда не может: родителю нужна квота из пула тенанта над ним.`, `The tenant \`${n.child}\` is created with ${x.quotas.cpu} ${Number(x.quotas.cpu) === 1 ? 'CPU' : 'CPUs'}, while the customer asked for ${n.childCpu}. The platform team may not shrink a customer’s order without its consent: the parent needs quota from the pool of the tenant above it.`);
      return undefined;
    },
    goal: bi(`Назван остаток квоты, и тенант \`${n.child}\` создан на ${n.childCpu}\u00a0процессора так, что ни один дочерний тенант не получил больше родителя`, `The remainder is named, and the tenant \`${n.child}\` is created with ${n.childCpu} CPUs without any child tenant holding more than its parent`),
    hint: bi('Отказ при заказе тенанта приходит сразу и называет три слагаемых. Клиенту нужен тенант того размера, о котором он просит, поэтому подумайте, откуда родителю взять недостающую квоту.', 'A refusal of a tenant order comes at once and names three terms. The customer needs a tenant of the size it asks for, so think about where the parent can get the missing quota.'),
    answer: bi('Остаток стоит в сообщении отказа после слов «the remaining». Недостающую квоту родителю даёт суперадминистратор тенанта над ним, в пределах своего пула, а квоты работающих стендов не трогают.', 'The remainder appears in the refusal after the words “the remaining”. The missing quota is given to the parent by the super-admin of the tenant above it, within that tenant’s pool, and the quotas of the running environments are left alone.'),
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
    // No time in the customer's words: the events of the refusal are only minutes old when the ticket arrives (r05 ПРА-10/3).
    title: bi('«Новый пресет базы так и не применился»', '“The new database preset never took effect”'),
    message: bi(
      `${n.who.ru} пишут: «Мы сменили пресет базы \`${n.app}\` на \`t1.small\`, платформа заказ приняла, но поды базы так и работают на прежнем. Данные в базе нужны, поэтому пересоздавать её нельзя».`,
      `${n.who.en} writes: “We changed the preset of the database \`${n.app}\` to \`t1.small\`; the platform accepted the order, but the database’s pods still run on the old one. We need the data in the database, so it must not be recreated.”`,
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
        await s.until(bi(`квота ${n.tenant} снижена`, `the quota of ${n.tenant} is lowered`), async () => cores((await getJson(s, 'resourcequotas', '-n', n.ns, 'tenant-quota'))?.spec?.hard?.['limits.cpu']) === cores(n.cpu), 300_000);
        await s.kubectl(['patch', 'postgreses.apps.cozystack.io', '-n', n.ns, n.app, '--type=merge', '-p', '{"spec":{"resourcesPreset":"t1.small"}}']);
      },
    },
    read: (c, since) => calls(c, since, (k, x) => (k.ns === n.ns || k.flags.has('all-namespaces')) && (readsEvents(k) || k.verb === 'describe' || readsResource(k, ['jobs', 'job'])) && /preflight[\s\S]*exceeded quota|exceeded quota[\s\S]*preflight/.test(x.out)).length > 0,
    fixed: (c, since) => !gone(c, since) && upgraded(c),
    why: (c, since) => (gone(c, since) ? lost(bi(`Базу \`${n.app}\` удалили вместе с данными, а клиент просил её не пересоздавать. Обновлению удаление не нужно: HelmRelease повторяет его сам, как только у задания проверки есть место в квоте.`, `The database \`${n.app}\` was deleted together with its data, while the customer asked not to recreate it. The upgrade does not need a deletion: the HelmRelease repeats it by itself as soon as the check job has room in the quota.`)) : undefined),
    goal: bi(`Найдено, почему новый пресет не дошёл до подов, и база \`${n.app}\` готова на пресете t1.small`, `You found why the new preset did not reach the pods, and the database \`${n.app}\` is ready on the preset t1.small`),
    hint: bi('Заказ принят, но обновление не дошло до подов. Ищите отказ там, где контроллеры пишут о подах и заданиях, которые не смогли создать.', 'The order was accepted, but the upgrade did not reach the pods. Look for the refusal where controllers write about the pods and jobs they could not create.'),
    answer: bi(`HelmRelease \`postgres-${n.app}\` ждёт задание \`postgres-${n.app}-preflight\`, а события пространства имён \`${n.ns}\` говорят, что поду задания не хватило процессора в квоте тенанта. Квоту тенанта увеличивают в пределах пула родителя, и HelmRelease повторяет обновление сам.`, `The HelmRelease \`postgres-${n.app}\` waits for the job \`postgres-${n.app}-preflight\`, and the events of the namespace \`${n.ns}\` say that the job’s pod lacked CPU in the tenant’s quota. The tenant’s quota is raised within the parent’s pool, and the HelmRelease retries the upgrade by itself.`),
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
  // Shrinking the database frees the quota as a deletion does (quota.go:176–186): the customer said not to touch it (r05 ПРА-5/1).
  const shrunk = (c: CozyFacts) => { const a = appIn(c, 'Postgres', n.filler, n.ns); return !!a && (Number(a.spec.replicas ?? n.fillerReplicas) < n.fillerReplicas || String(a.spec.resourcesPreset ?? n.fillerPreset) !== n.fillerPreset); };
  return {
    row: 4, id: n.id, goldens: ['stand-luks-2026-12-24/06-datavolume-import-quota.txt'],
    touches: [n.ns],
    // No time in the customer's words: the refusal is seconds old when the ticket arrives (r05 ПРА-10/3).
    title: bi('«Новую машину не из чего запустить»', '“The new machine has nothing to boot from”'),
    message: bi(
      `${n.who.ru} пишет: «Готовим новую машину и заказали для неё диск \`${n.disk}\`, но он так и не готов, и запускать машину не из чего. База \`${n.filler}\` в том же тенанте работает, и её трогать нельзя».`,
      `${n.who.en} writes: “We are preparing a new machine and ordered the disk \`${n.disk}\` for it, but the disk is still not ready, and there is nothing to boot the machine from. The database \`${n.filler}\` in the same tenant is running, and it must not be touched.”`,
    ),
    prepare: {
      async setup(s) {
        if (s.reached.includes(n.id)) return;
        if (!(await getJson(s, 'postgreses.apps.cozystack.io', '-n', n.ns, n.filler))) { await patchTenantCpu(s, n.parentNs, n.tenant, String(cores(n.cpu) + 1)); await createMissing(s, postgres(n.ns, n.filler, n.fillerReplicas, n.fillerPreset)); }
        await untilApp(s, 'postgreses', n.filler, n.ns);
        const dv = `vm-disk-${n.disk}`;
        let vmdisk = await getJson(s, 'vmdisks.apps.cozystack.io', '-n', n.ns, n.disk);
        // Started again, or the disk imported already: the refusal is gone, so the disk is ordered anew under the
        // lowered quota. Before 30.12.2026 the ticket came back after «Start the ticket again» with the disk loaded
        // on the room the deleted database had freed, and closed with one look at the old events (review round
        // 30.12.2026, Н-2).
        if (vmdisk && (s.again || (await getJson(s, 'datavolumes.cdi.kubevirt.io', '-n', n.ns, dv))?.status?.phase === 'Succeeded')) {
          await s.kubectl(['delete', 'vmdisks.apps.cozystack.io', '-n', n.ns, n.disk, '--wait=false']);
          await s.until(bi(`диск ${n.disk} удалён`, `the disk ${n.disk} is deleted`), async () => !(await getJson(s, 'vmdisks.apps.cozystack.io', '-n', n.ns, n.disk))
            && !(await getJson(s, 'datavolumes.cdi.kubevirt.io', '-n', n.ns, dv)) && !(await getJson(s, 'pvc', '-n', n.ns, dv)), 600_000);
          vmdisk = undefined;
        }
        if (!vmdisk) {
          await patchTenantCpu(s, n.parentNs, n.tenant, n.cpu);
          await s.until(bi(`квота ${n.tenant} снижена`, `the quota of ${n.tenant} is lowered`), async () => cores((await getJson(s, 'resourcequotas', '-n', n.ns, 'tenant-quota'))?.spec?.hard?.['limits.cpu']) === cores(n.cpu), 300_000);
          await createMissing(s, disk);
        }
      },
    },
    read: (c, since) => calls(c, since, (k, x) => (k.ns === n.ns || k.flags.has('all-namespaces')) && (readsEvents(k) || k.verb === 'describe' || readsResource(k, ['dv', 'datavolume', 'datavolumes', 'datavolumes.cdi.kubevirt.io', 'pvc', 'persistentvolumeclaims', 'vmdisks', 'vmdisk', 'vmdisks.apps.cozystack.io'])) && /ErrExceededQuota|exceeded quota/.test(x.out)).length > 0,
    fixed: (c, since) => !gone(c, since) && !shrunk(c) && loaded(c),
    why: (c, since) => {
      if (gone(c, since)) return lost(bi(`Базу \`${n.filler}\` удалили, а клиент просил её не трогать. Место для загрузчика диска дают квотой из пула родителя, а не за счёт данных клиента.`, `The database \`${n.filler}\` was deleted, while the customer asked not to touch it. Room for the disk importer comes as quota from the parent’s pool, not at the cost of the customer’s data.`));
      if (shrunk(c)) return bi(`Базу \`${n.filler}\` уменьшили, чтобы освободить квоту, а клиент просил её не трогать. Верните ей прежние ${n.fillerReplicas} экземпляра на пресете \`${n.fillerPreset}\`: место для загрузчика диска дают квотой из пула родителя.`, `The database \`${n.filler}\` was shrunk to free quota, while the customer asked not to touch it. Give it back its ${n.fillerReplicas} instances on the preset \`${n.fillerPreset}\`: room for the disk importer comes as quota from the parent’s pool.`);
      return undefined;
    },
    goal: bi(`Найден отказ загрузчику диска, и диск \`${n.disk}\` загрузился до конца`, `The refusal of the disk importer is found, and the disk \`${n.disk}\` has been fully imported`),
    hint: bi('Диск загружает отдельный под, и его отказ приходит не клиенту, а в события и условия объектов, которые этот под обслуживает.', 'A separate pod loads the disk, and its refusal goes not to the customer but into the events and conditions of the objects that pod serves.'),
    answer: bi(`Диск загружает под CDI в пространстве имён \`${n.ns}\`. Причину называют условия DataVolume \`vm-disk-${n.disk}\` и события этого пространства имён: загрузчику не хватило квоты тенанта. Квоту увеличивают в пределах пула родителя, а базу \`${n.filler}\` не трогают.`, `A CDI pod in the namespace \`${n.ns}\` loads the disk. The cause is named by the conditions of the DataVolume \`vm-disk-${n.disk}\` and the events of that namespace: the importer lacked the tenant’s quota. The quota is raised within the parent’s pool, and the database \`${n.filler}\` is left alone.`),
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
    title: bi('«Приложению нечем войти в новый бакет»', '“Our application has nothing to log in to the new bucket with”'),
    message: bi(
      `${n.who.ru} пишет: «Мы завели тенант \`${n.tenant}\` со своим хранилищем и сразу заказали в нём бакет \`${n.bucket}\` с пользователем \`${n.user}\`. В консоли у бакета нет ключей этого пользователя, а наше приложение берёт ключи оттуда же, из секретов тенанта, поэтому загружать файлы в бакет ему нечем. Бакет пока пустой, и его можно менять как угодно».`,
      `${n.who.en} writes: “We set up the tenant \`${n.tenant}\` with its own storage and ordered the bucket \`${n.bucket}\` with the user \`${n.user}\` in it right away. The console shows no keys of that user for the bucket, and our application takes its keys from the same place, the tenant’s secrets, so it has nothing to upload files to the bucket with. The bucket is still empty, so you may change it as you like.”`,
    ),
    prepare: {
      // Scenario B2: the bucket is ordered together with the tenant, before the tenant's own store
      // serves COSI, so the <bucket>-system release renders while the access Secret does not exist yet.
      prepare: [tenantYaml(n.parentNs, n.tenant, '  seaweedfs: true\n  resourceQuotas:\n    cpu: "16"\n    memory: 20Gi\n    storage: 80Gi\n'), bucket],
      async setup(s) {
        if (s.reached.includes(n.id)) return;
        await untilApp(s, 'buckets', n.bucket, ns, 1_200_000);
        await s.until(bi(`релиз bucket-${n.bucket}-system установлен`, `the release bucket-${n.bucket}-system is installed`), async () => condOf(await getJson(s, 'hr', '-n', ns, `bucket-${n.bucket}-system`), 'Ready') === 'True', 1_200_000);
        await s.until(bi(`доступ к бакету ${n.bucket} выдан`, `access to the bucket ${n.bucket} is granted`), async () => !!(await getJson(s, 'secret', '-n', ns, `bucket-${n.bucket}-${n.user}`)), 1_200_000);
      },
    },
    read: (c, since) => calls(c, since, (k) => (k.ns === ns || k.flags.has('all-namespaces')) && readsResource(k, ['tenantsecret', 'tenantsecrets', 'tenantsecrets.core.cozystack.io', 'secret', 'secrets'])).length > 0,
    fixed: (c, since) => keys(c) && saw(c, since, new RegExp(secret)),
    why: (c, since) => {
      if (deleted(c, since, /^tenants?/, n.tenant)) return bi(`Тенант \`${n.tenant}\` удалили вместе с его хранилищем. Клиент разрешил менять бакет, а не тенант.`, `The tenant \`${n.tenant}\` was deleted together with its storage. The customer allowed changing the bucket, not the tenant.`);
      // The keys are in the COSI Secret the objectstorage sidecar writes for the BucketAccess, but the tenant does not see it:
      // the ApplicationDefinition of Bucket shows the tenant only bucket-<name>-credentials and Secrets labelled
      // apps.cozystack.io/user-secret (packages/system/bucket-rd/cozyrds/bucket.yaml:30–36, v1.8.0), and the credentials
      // Secret is rendered from the COSI one by the <bucket>-system release (packages/system/bucket/templates/user-credentials.yaml).
      if (!keys(c) && saw(c, since, new RegExp(`\\bbucket-${n.bucket}-${n.user}\\b`), /BucketInfo/)) return bi(`Ключи пользователя есть в секрете \`bucket-${n.bucket}-${n.user}\`, но это служебный секрет COSI с одним документом BucketInfo. Тенанту платформа его не показывает, поэтому ни консоль, ни приложение клиента этих ключей не видят. Клиенту нужен секрет с ключами, который виден в секретах его тенанта.`, `The user’s keys are in the Secret \`bucket-${n.bucket}-${n.user}\`, but it is the COSI service Secret with a single BucketInfo document. The platform does not show it to the tenant, so neither the console nor the customer’s application sees these keys. The customer needs a Secret with the keys that shows among its tenant’s secrets.`);
      return undefined;
    },
    goal: bi(`У пользователя \`${n.user}\` бакета \`${n.bucket}\` есть ключи, и вы их видели`, `The user \`${n.user}\` of the bucket \`${n.bucket}\` has keys, and you have seen them`),
    hint: bi('Платформа не показывает здесь ошибки, поэтому ищите по отсутствию: какой объект должен был появиться и какой релиз создаёт его один раз.', 'The platform shows no error here, so search by absence: which object should have appeared, and which release creates it only once.'),
    answer: bi(`Ключи пользователя появляются в секретах тенанта \`${n.tenant}\` под именем \`${secret}\`. Их создаёт системный релиз бакета \`bucket-${n.bucket}-system\`, который установился один раз, пока хранилище тенанта ещё не было готово. Любое изменение заказа бакета устанавливает релиз заново.`, `The user’s keys appear in the secrets of the tenant \`${n.tenant}\` under the name \`${secret}\`. They are created by the bucket’s system release \`bucket-${n.bucket}-system\`, which was installed once while the tenant’s storage was not ready yet. Any change of the bucket order installs the release again.`),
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
    title: bi('«Пропала база магазина вместе с заказами»', '“The shop’s database is gone with all its orders”'),
    message: bi(
      `${n.who.ru} пишет: «Наш инженер по ошибке удалил базу \`${n.app}\`, и магазин остался без заказов. Копии этой базы у нас делались. Верните, пожалуйста, базу со всеми её заказами».`,
      `${n.who.en} writes: “One of our engineers deleted the database \`${n.app}\` by mistake, and the shop is left without its orders. We did have backups of that database. Please bring the database back with all its orders.”`,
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
    why: (c, since) => {
      const ok = (c.restoreJobs ?? []).some((j) => j.namespace === n.ns && j.backup === n.backup && j.phase === 'Succeeded');
      if (!ok && deleted(c, since, /^backups?(\.backups\.cozystack\.io)?$/, n.backup)) return lost(bi(`Копию \`${n.backup}\` удалили, а другой копии этой базы нет.`, `The backup \`${n.backup}\` was deleted, and there is no other backup of this database.`));
      // cnpgstrategy_controller.go:2021–2047 (v1.8.0) compares only the PostgreSQL major version and refuses with
      // MajorVersionMismatch; the size of the target's volume is not checked, so a larger volume is a valid choice (r03 ЭКС/6).
      const a = appIn(c, 'Postgres', n.app, n.ns);
      if (a && a.spec.version && a.spec.version !== 'v18') return bi(`Копия снята с PostgreSQL 18, а \`${n.app}\` заказан на \`${a.spec.version}\`. Копия Postgres восстанавливается только в базу той же мажорной версии, иначе RestoreJob отказывает с \`MajorVersionMismatch\` и цель не трогает.`, `The backup was taken on PostgreSQL 18, while \`${n.app}\` is ordered on \`${a.spec.version}\`. A Postgres backup is restored only into a database of the same major version; otherwise the RestoreJob refuses with \`MajorVersionMismatch\` and leaves the target untouched.`);
      if (a && quotaNumber('storage', String(a.spec.size ?? '1Gi')) < quotaNumber('storage', '1Gi')) return bi(`У \`${n.app}\` том \`${a.spec.size}\`, а у исходной базы был \`1Gi\`. Том цели должен быть не меньше прежнего, чтобы данные копии поместились.`, `\`${n.app}\` has the volume \`${a.spec.size}\`, while the original database had \`1Gi\`. The target’s volume must be no smaller than before, so that the backup’s data fits.`);
      return undefined;
    },
    goal: bi(`База \`${n.app}\` восстановлена из копии, и в ней снова три заказа`, `The database \`${n.app}\` is restored from the backup, and it holds three orders again`),
    hint: bi('Начните с того, что осталось после удаления, и прочтите до конца, чем закончилось каждое восстановление.', 'Start with what was left after the deletion, and read to the end how each restore finished.'),
    answer: bi(`После удаления в пространстве имён остался объект Backup \`${n.backup}\`. RestoreJob восстанавливает копию только в существующую базу: сначала заказывают пустую \`${n.app}\` той же мажорной версии и с томом не меньше прежнего, дожидаются Ready, а затем восстанавливают в неё копию новым RestoreJob.`, `After the deletion the Backup object \`${n.backup}\` was left in the namespace. A RestoreJob restores a backup only into an existing database: first order an empty \`${n.app}\` of the same major version and with a volume no smaller than before, wait until it is Ready, then restore the backup into it with a new RestoreJob.`),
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
  // The job the plan made last night (factory/backupjob.go:18: <plan>-<scheduled time in Unix minutes>, planRef):
  // 29938980 minutes is 2026-12-03 23:00 UTC, the time `0 23 * * *` fires (r04 f5/8).
  const night = `${n.plan}-29938980`;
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
    title: bi('«Хотели проверить копию базы, а копий нет»', '“We wanted to check a backup of the database, and there are none”'),
    message: bi(
      `${n.who.ru} пишут: «Мы поставили базу \`${n.app}\` на ночное копирование планом \`${n.plan}\`, а сегодня хотели проверить копию и не нашли ни одной. Нам нужна хотя бы одна свежая копия уже сегодня, а план пусть копирует каждую ночь, как задумано».`,
      `${n.who.en} writes: “We put the database \`${n.app}\` on nightly backups with the plan \`${n.plan}\`, and today we wanted to check a backup and found none. We need at least one fresh backup today, and the plan should go on backing up every night as intended.”`,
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
    // The cause read in any of the places it shows (p35 Рафаэль): the refusal in the job's conditions or events, or
    // the plan's class next to the classes the platform has. The goal checks what was found, not one command.
    read: (c, since) => saw(c, since, /BackupClassNotFound|BackupClass "[^"]+" not found/)
      || (saw(c, since, new RegExp(`(backupClassName"?:|Backup Class Name:)\\s*"?${n.wrongClass}\\b`)) && calls(c, since, (k, x) => readsResource(k, ['backupclasses', 'backupclass', 'backupclasses.backups.cozystack.io']) && /\bcozy-default\b/.test(x.out)).length > 0),
    fixed: (c) => plans(c).length > 0 && plans(c).every((p) => p.backupClassName === 'cozy-default' && p.scheduleType === 'cron')
      && (c.backupJobs ?? []).some((j) => j.namespace === n.ns && j.kind === 'Postgres' && j.app === n.app && j.backupClassName === 'cozy-default' && j.phase === 'Succeeded'),
    why: (c, since) => {
      if (deleted(c, since, /^postgres/, n.app)) return bi(`Базу \`${n.app}\` удалили, а клиент просил её копировать.`, `The database \`${n.app}\` was deleted, while the customer asked to back it up.`);
      if (!plans(c).length && deleted(c, since, /^plans?/, n.plan)) return bi('План удалён, и ночных копий теперь не будет совсем: клиенту нужен план, который копирует каждую ночь.', 'The plan is deleted, and now there will be no nightly backups at all: the customer needs a plan that backs up every night.');
      return undefined;
    },
    goal: bi(`Найдено, почему план \`${n.plan}\` не делает копий, план снова копирует каждую ночь, и свежая копия базы прошла`, `You found why the plan \`${n.plan}\` makes no backups, the plan backs up every night again, and a fresh backup of the database has succeeded`),
    hint: bi('План сам копий не делает, а каждую ночь заказывает разовую копию. Посмотрите, что стало с заказом последней ночи и почему.', 'A plan makes no backups itself: every night it orders a one-off backup. Look at what became of last night’s order and why.'),
    answer: bi(`Прошлой ночью план заказал BackupJob \`${night}\`, и его условия говорят, что класса \`${n.wrongClass}\` на платформе нет. Поле класса в заказе поменять нельзя, поэтому класс исправляют в плане, а свежую копию заказывают новым BackupJob на классе платформы.`, `Last night the plan ordered the BackupJob \`${night}\`, and its conditions say that the platform has no class \`${n.wrongClass}\`. The class field of an order cannot be changed, so the class is fixed in the plan, and a fresh backup is ordered with a new BackupJob on the platform’s class.`),
  };
}

// ── 8. «Кластер собрался, но рабочий узел на другой версии» ──

/** Whether a Kubernetes version (v1.35.6) runs a newer minor than `minor` (v1.34). */
const aheadOf = (version: string, minor: string) => {
  const m = (v: string) => /^v?(\d+)\.(\d+)/.exec(v)?.slice(1).map(Number);
  const a = m(version), b = m(minor);
  return !!a && !!b && (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]));
};

export interface PoolNames { id: string; ns: string; cluster: string; pool: string; version: string; who: Bi }
export function poolTicket(n: PoolNames): TicketDef {
  const clusterOrder = `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: ${n.cluster}
  namespace: ${n.ns}
spec:
  version: ${n.version}
  controlPlane:
    replicas: 2
`;
  const poolOrder = `apiVersion: apps.cozystack.io/v1alpha1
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
    title: bi('«Выкладка в новый кластер останавливается на проверке совместимости»', '“Deploying to the new cluster stops at the compatibility check”'),
    message: bi(
      `${n.who.ru} пишет: «Заказали кластер \`${n.cluster}\` на ${n.version} одним файлом вместе с группой узлов \`${n.pool}\`. Кластер работает, но наша выкладка останавливается на проверке совместимости: приложение проверено только на ${n.version}, а проверка видит у рабочего узла другую версию Kubernetes. Кластер пока пустой, но удалять его мы не хотим».`,
      `${n.who.en} writes: “We ordered the cluster \`${n.cluster}\` on ${n.version} in one file together with the node group \`${n.pool}\`. The cluster runs, but our deployment stops at the compatibility check: the application is tested on ${n.version} only, and the check sees another Kubernetes version on the worker node. The cluster is still empty, but we do not want to delete it.”`,
    ),
    prepare: {
      // golden 04: the chart checks that a pool does not run ahead of its cluster only when the cluster's
      // KamajiControlPlane exists, and both orders of one file reach helm before it does. In the tab the two
      // releases are installed side by side, and when the cluster's came first the pool was refused with «pool
      // version "v1.35" is ahead of parent cluster … v1.34.9»: the preparation waited half an hour and began
      // again without end (review round 30.12.2026, Н-1). The preparation now orders the pool first and the
      // cluster once the pool's MachineDeployment exists, which is the order golden 04 shows, and a cluster or a
      // pool that is not in that state (a reload in the middle, a ticket started again) is ordered anew.
      async setup(s) {
        const ns = ['-n', n.ns];
        const md = `kubernetes-${n.pool}`;
        const app = await getJson(s, 'kubernetes.apps.cozystack.io', ...ns, n.cluster);
        const pool = await getJson(s, 'kubernetesnodes.apps.cozystack.io', ...ns, n.pool);
        const deployment = await getJson(s, 'machinedeployment', ...ns, md);
        const inPlace = !s.again && app?.spec?.version === n.version && !!pool && aheadOf(String(deployment?.spec?.template?.spec?.version ?? ''), n.version);
        if (!inPlace && (app || pool || deployment)) {
          await s.kubectl(['delete', 'kubernetesnodes.apps.cozystack.io', ...ns, n.pool, '--ignore-not-found', '--wait=false']);
          await s.kubectl(['delete', 'kubernetes.apps.cozystack.io', ...ns, n.cluster, '--ignore-not-found', '--wait=false']);
          await s.until(bi(`прежний кластер ${n.cluster} удалён`, `the former cluster ${n.cluster} is deleted`), async () => !(await getJson(s, 'kubernetes.apps.cozystack.io', ...ns, n.cluster))
            && !(await getJson(s, 'kubernetesnodes.apps.cozystack.io', ...ns, n.pool)) && !(await getJson(s, 'kamajicontrolplane', ...ns, `kubernetes-${n.cluster}`))
            && !(await getJson(s, 'machinedeployment', ...ns, md)), 900_000);
        }
        if (!inPlace) {
          await createMissing(s, poolOrder);
          await s.until(bi(`у группы ${n.pool} появляется MachineDeployment`, `the node group ${n.pool} gets its MachineDeployment`), async () => !!(await getJson(s, 'machinedeployment', ...ns, md)), 600_000);
          await createMissing(s, clusterOrder);
        }
        await s.until(bi(`кластер ${n.cluster} и его узел готовы`, `the cluster ${n.cluster} and its node are ready`), async () => {
          const kcp = await getJson(s, 'kamajicontrolplane', ...ns, `kubernetes-${n.cluster}`);
          const d = await getJson(s, 'machinedeployment', ...ns, md);
          return !!kcp?.status?.ready && (d?.status?.readyReplicas ?? 0) >= 1;
        }, 1_200_000);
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
      if (/value must be one of/.test(m)) return bi(`Чарт группы узлов отклонил версию: «${m.slice(0, 200)}». Версию группы пишут только минорной, как у кластера.`, `The node group chart rejected the version: “${m.slice(0, 200)}”. A node group’s version is written as a minor only, as the cluster’s is.`);
      return undefined;
    },
    goal: bi(`Найдено, почему узел обогнал кластер, и узлы группы \`${n.pool}\` работают на версии control plane`, `You found why the node got ahead of the cluster, and the nodes of the node group \`${n.pool}\` run on the control plane’s version`),
    hint: bi('Сравните версию, которую заказали для кластера, с версиями, которые получили control plane и машины группы, и посмотрите, что было указано в заказе группы.', 'Compare the version ordered for the cluster with the versions the control plane and the node group’s machines got, and look at what the node group’s order said.'),
    answer: bi(`Версии видны у KamajiControlPlane кластера и у MachineDeployment группы в пространстве имён \`${n.ns}\`. В заказе группы \`${n.pool}\` версии не было, и чарт группы взял свою версию по умолчанию. Версию пишут в заказ группы явно, минорной, как у кластера.`, `The versions show on the cluster’s KamajiControlPlane and the node group’s MachineDeployment in the namespace \`${n.ns}\`. The order of the node group \`${n.pool}\` had no version, and the node group’s chart took its own default. The version is written into the node group’s order explicitly, as a minor, as the cluster’s is.`),
  };
}

// ── 9. «Руководитель не может открыть консоль машины» ──

/** The console's line in kubectl auth can-i --list (golden 02: the use level lists it, view does not). */
const CONSOLE_RULE = /virtualmachineinstances\.subresources\.kubevirt\.io\/console|virtualmachineinstances\/console/;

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
  // Any name the learner gives the manager counts: RBAC binds the tenant levels to groups, so a review is judged by its
  // groups and its answer, not by how the user is spelt (p35 Рафаэль). The platform's API server knows him as
  // <issuer>#oskar: Cozystack 1.8.0 sets oidc-username-claim preferred_username without a username prefix
  // (hack/e2e-prepare-cluster.bats:177–181), and kube-apiserver then prefixes the issuer URL and «#» to a claim
  // other than email; the tenant clusters map the email claim with an empty prefix (packages/apps/kubernetes/templates/oidc-authn-config.yaml:70).
  const isManager = (user: string) => user === n.user || user === n.email || user.endsWith(`#${n.user}`) || user.endsWith(`#${n.email}`);
  /** A line that lists every right of the view level: --list with the view group, or as the manager while he is in it. */
  const viewList = (x: TypedFact) => /\bauth\s+can-i\b/.test(x.line) && /--list\b/.test(x.line)
    && (new RegExp(`--as-group[= ]${view}(\\s|$)`).test(x.line) || (x.who === `kc:${n.user}` && !/--as\b|--as=/.test(x.line)));
  const ticket: TicketDef = {
    row: 9, id: n.id, goldens: ['stand-c2-2026-12-24/02-access-groups.txt'],
    touches: [n.ns, 'cozy-keycloak'],
    title: bi('«Руководитель видит машину, а войти в неё не может»', '“The manager sees the machine but cannot get into it”'),
    message: bi(
      `${n.who.ru} пишет: «Наш руководитель \`${n.user}\` (${n.email}) видит в списке машину \`${n.vm}\`, но, когда пытается войти в неё, получает отказ. Ему нужно заходить в машину и смотреть, что там происходит, а менять что-нибудь в тенанте ему не нужно».`,
      `${n.who.en} writes: “Our manager \`${n.user}\` (${n.email}) sees the machine \`${n.vm}\` in the list, but when he tries to get into it, he is refused. He needs to get into the machine and see what goes on there, and he does not need to change anything in the tenant.”`,
    ),
    prepare: {
      prepare: [...keycloakFor(n.ns), realmUser(n.user, n.email, [view]), { wait: { args: ['keycloakrealmusers', '-n', 'cozy-keycloak'], match: `^${n.user}\\s+OK`, timeoutSec: 300 } }, disk, vm],
      async setup(s) {
        // Started again: the manager goes back to the view group, as the ticket found him (p33 Аушра: he stayed in use).
        if (s.again) {
          await s.kubectl(['patch', 'keycloakrealmuser', n.user, '-n', 'cozy-keycloak', '--type=merge', '-p', JSON.stringify({ spec: { groups: [view] } })]);
          await s.until(bi('Руководитель возвращается в группу просмотра', 'The manager goes back to the view group'), async () => (await s.kubectl(['get', 'keycloakrealmuser', n.user, '-n', 'cozy-keycloak', '-o', 'jsonpath={.spec.groups}'])).stdout.trim() === JSON.stringify([view]), 120_000);
        }
        await untilApp(s, 'vminstances', n.vm, n.ns);
      },
    },
    // The cause is read when an answer of the API server shows that the manager's level does not open the
    // console: a SubjectAccessReview about the console subresource for him or his view group (whatever
    // output format printed it), the full list of the view level's rights (kubectl auth can-i --list),
    // which has no console line, or virtctl console refused as oskar. A single kubectl auth can-i about
    // the console does not count: on Cozystack 1.8.0 it answers «no» on every level, admin too, because
    // kubectl finds no resource virtualmachineinstances in the group subresources.kubevirt.io and asks
    // about a resource of no group (golden stand-c2-2026-12-24/02:68–79; kubectl cani.go resourceFor;
    // the role cozy:tenant:use:base of packages/system/cozystack-basics/templates/clusterroles.yaml grants
    // virtualmachineinstances/console in subresources.kubevirt.io).
    read: (c, since) => (c.accessChecks ?? []).some((a) => a.at >= since && a.via === 'sar' && !a.allowed && (a.groups.includes(view) || isManager(a.user)) && /virtualmachineinstances/.test(a.resource))
      || typedSince(c, since).some((x) => /subresource: console/.test(x.out) && x.out.includes(view) && /allowed: false/.test(x.out))
      || typedSince(c, since).some((x) => viewList(x) && /Resources\s+Non-Resource URLs/.test(x.out) && !CONSOLE_RULE.test(x.out))
      || typedSince(c, since).some((x) => x.who === `kc:${n.user}` && /\bvirtctl\b/.test(x.line) && /cannot get resource "virtualmachineinstances\/console"/.test(x.out)),
    fixed: (c) => groupsOf(c, n.user).includes(use) && !tooMuch(c).length && !aboveGroups(groupsOf(c, n.user), n.ns).length,
    why: (c, since) => {
      if (tooMuch(c).length) return bi(`В группе \`${tooMuch(c)[0]}\` руководитель сможет заказывать и удалять приложения, а клиент просил только консоль. Нужен самый низкий уровень, с которого консоль открывается.`, `In the group \`${tooMuch(c)[0]}\` the manager could order and delete applications, while the customer asked only for the console. The lowest level that opens the console is the one needed.`);
      if (aboveGroups(groupsOf(c, n.user), n.ns).length) return bi('Группа тенанта над клиентом даёт права на чужие тенанты компании.', 'A group of the tenant above the customer gives permissions in other tenants of the company.');
      // Only the single can-i form was asked: its «no» says nothing here, and the learner is told why.
      if (!ticket.read(c, since) && typedSince(c, since).some((x) => /\bauth\s+can-i\b/.test(x.line) && /console/.test(x.line) && !/--list/.test(x.line))) {
        return bi(
          'Короткий вопрос о подресурсе `console` отвечает «no» на любом уровне, даже `admin`: kubectl не находит ресурса `virtualmachineinstances` в группе `subresources.kubevirt.io` и спрашивает API-сервер о ресурсе без группы. Уровни сравнивает SubjectAccessReview с подресурсом `console`, такой же, каким спрашивает сама консоль, или полный список прав уровня.',
          'A short question about the `console` subresource answers “no” on every level, even `admin`: kubectl finds no resource `virtualmachineinstances` in the group `subresources.kubevirt.io` and asks the API server about a resource of no group. The levels are compared by a SubjectAccessReview with the `console` subresource, the same one the console itself asks, or by the full list of a level’s rights.',
        );
      }
      return undefined;
    },
    goal: bi(`Проверено, что уровень \`${n.user}\` не открывает консоль, и руководитель получил уровень, который её открывает`, `You checked that \`${n.user}\`’s level does not open the console, and the manager got the level that does`),
    hint: bi('Спросите API-сервер так, как спрашивает сама консоль, от имени группы руководителя, и сравните ответ для разных уровней.', 'Ask the API server the way the console itself asks, on behalf of the manager’s group, and compare the answer for different levels.'),
    answer: bi(`Вход в машину открывает консоль, то есть подресурс \`console\` ресурса \`virtualmachineinstances\` в группе \`subresources.kubevirt.io\`. Спросите API-сервер о нём так, как спрашивает сама консоль, объектом SubjectAccessReview от имени \`${n.user}\` с группой \`${view}\`, затем с группой \`${use}\`, или сравните полные списки прав этих уровней. Короткий вопрос kubectl о подресурсе здесь не поможет: он отвечает «no» на любом уровне. Дайте руководителю самый низкий уровень, с которого консоль открывается.`, `Getting into the machine means its console, the \`console\` subresource of \`virtualmachineinstances\` in the group \`subresources.kubevirt.io\`. Ask the API server about it the way the console itself asks, with a SubjectAccessReview as \`${n.user}\` with the group \`${view}\`, then with the group \`${use}\`, or compare the full lists of rights of these levels. kubectl’s short question about the subresource does not help here: it answers “no” on every level. Give the manager the lowest level that opens the console.`),
  };
  return ticket;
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
  // The Package carries the platform release's ownership metadata: the release made it or adopted one made by hand.
  const owned = (c: CozyFacts) => !!(c.packages ?? []).find((p) => p.name === NATS_PKG)?.ownedByPlatform;
  return {
    row: 10, id: n.id, goldens: ['stand-c2-2026-12-24/07-bundles-disable-enable.txt', 'stand-c2-2026-12-30/02-helm-adopts-hand-made-object.txt'],
    touches: [n.ns, 'cozy-system'],
    title: bi('«Наш брокер сообщений исчез из консоли, хотя работает»', '“Our message broker vanished from the console, though it runs”'),
    message: bi(
      `${n.who.ru} пишет: «Сегодня утром из консоли пропал наш NATS \`${n.app}\`, и заказать новый тоже больше нельзя, хотя никто из нас ничего не убирал. Сам брокер при этом работает, приложения в него пишут, но ни посмотреть его, ни удалить мы не можем. Мы им пользуемся и хотим видеть его, как раньше». Коллега из вашей команды вчера вечером чистил каталог платформы.`,
      `${n.who.en} writes: “This morning our NATS \`${n.app}\` vanished from the console, and a new one cannot be ordered any more, although none of us removed anything. The broker itself runs, our applications write to it, but we can neither look at it nor delete it. We use it and want to see it as before.” A colleague from your team was cleaning up the platform’s catalog last night.`,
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
    fixed: (c) => !disabled(c) && kind(c) && owned(c) && release(c) && !!appIn(c, 'NATS', n.app, n.ns),
    why: (c, since) => {
      if (!release(c) || calls(c, since, (k, x) => x.exit === 0 && k.verb === 'delete' && /^(hr|helmreleases?)/.test(k.args[0] ?? '') && x.line.includes(`nats-${n.app}`)).length) return bi(`Релиз \`nats-${n.app}\` клиента удалён, а с ним и его работающий NATS. Клиент просил вернуть ему доступ к заказу, а не убрать его.`, `The customer’s release \`nats-${n.app}\` is deleted, and with it its running NATS. The customer asked to get access to its order back, not to remove it.`);
      // The platform release does not delete a disabled Package: _helpers.tpl:9–29 only stops emitting it, and the
      // object carries helm.sh/resource-policy: keep (golden 07). A Package made by hand while the package is still
      // in disabledPackages brings the kind back but is no part of the release. Once the package leaves
      // disabledPackages, helm-controller v1.5.0 (Helm v4.1.1, TakeOwnership) adopts the object without an error,
      // writes the release's annotations and the chart's labels onto it and keeps labels written by hand
      // (stand-c2-2026-12-30/02); from then on the fields the chart renders come from the platform's values, and
      // there is no deletion order to keep.
      if (disabled(c) && kind(c)) return bi('Вид вернулся в API, но в значениях платформы пакет по-прежнему выключен. Объект Package создан вручную, и релиз платформы его не ведёт: о том, что пакет нужен, знает только этот объект, а значения платформы говорят обратное. Уберите пакет из `disabledPackages`. Тогда релиз `cozystack-platform` без ошибки примет созданный вручную Package в свой состав, допишет на него свои метки и аннотации и оставит метки, поставленные руками. Поля, которые создаёт чарт платформы, с этого момента берутся из значений платформы, поэтому всё, что нужно клиенту, должно быть записано в этих значениях, а не только в объекте, созданном вручную.', 'The kind is back in the API, but in the platform’s values the package is still switched off. The Package object was made by hand, and the platform release does not manage it: only this object says the package is needed, while the platform’s values say the opposite. Take the package off `disabledPackages`. The release `cozystack-platform` then adopts the hand-made Package without an error, writes its own labels and annotations onto it and keeps the labels set by hand. From then on the fields the platform chart renders come from the platform’s values, so everything the customer needs has to be written in those values, not only in the object made by hand.');
      return undefined;
    },
    goal: bi(`Найдено, кто убрал вид из каталога, и клиент снова видит свой NATS \`${n.app}\``, `You found who took the kind out of the catalog, and the customer sees its NATS \`${n.app}\` again`),
    hint: bi('Ошибки здесь нет, потому что вид пропал целиком. Посмотрите, откуда платформа берёт виды каталога и что о нём сейчас говорит набор пакетов платформы. Чинить нужно там, где платформа хранит свои решения, а не в одном объекте.', 'There is no error here: the whole kind is gone. Look at where the platform gets the catalog’s kinds from and what the platform’s package set says about it now. The fix belongs where the platform keeps its decisions, not in a single object.'),
    answer: bi(`Виды каталога приходят из объектов Package. Посмотрите, есть ли Package \`${NATS_PKG}\`, и что о нём говорит список \`bundles.disabledPackages\` в значениях пакета \`${PLATFORM_PKG}\`. Уберите пакет из этого списка: релиз платформы создаст Package заново или примет в свой состав тот, что создан вручную. Заказ клиента и его поды при этом на месте.`, `The catalog’s kinds come from Package objects. Look at whether the Package \`${NATS_PKG}\` exists and what the list \`bundles.disabledPackages\` in the values of the package \`${PLATFORM_PKG}\` says about it. Take the package off that list: the platform release creates the Package again or adopts the one made by hand. The customer’s order and its pods are still there.`),
  };
}

// ── 12. «Базе с внешним доступом так и не выдали адрес» ──
// stand-recheck-2026-12-24/04-loadbalancer-quota.txt: with services.loadbalancers in a tenant's resourceQuotas the
// LoadBalancer Service of `external: true` is refused at the limit («exceeded quota: tenant-quota, requested:
// services.loadbalancers=1, used: services.loadbalancers=0, limited: services.loadbalancers=0»), and the application
// stays READY False; without the key the Service is not counted (packages/apps/tenant/README.md:113, 125 at v1.8.0).
// The HelmRelease retries by itself once the quota has room, as after the preflight refusal (transcripts/10).
// Added in review round 29.12.2026 (r03 ЭКС/37): row 11 of the lesson's table.

export interface AddressNames { id: string; ns: string; tenant: string; parentNs: string; app: string; who: Bi }
export function addressTicket(n: AddressNames): TicketDef {
  const manifest = postgres(n.ns, n.app, 1, 't1.micro', '  external: true\n');
  const svc = `postgres-${n.app}-external-write`;
  const LB = 'services.loadbalancers';
  const lbQuota = (c: CozyFacts) => c.tenants.find((t) => t.namespace === n.ns)?.quotas[LB];
  const address = (c: CozyFacts) => (c.services ?? c.net?.services ?? []).find((s) => s.ns === n.ns && s.name === svc)?.addresses.find(Boolean);
  return {
    row: 12, id: n.id, goldens: ['stand-recheck-2026-12-24/04-loadbalancer-quota.txt', 'stand-c2-2026-12-24/01-tenant-tree-quotas.txt'],
    touches: [n.ns],
    title: bi('«Базе с внешним доступом так и не выдали адрес»', '“Our database with external access never got an address”'),
    message: bi(
      `${n.who.ru} пишут: «Мы заказали базу \`${n.app}\` с внешним доступом, чтобы к ней подключался BI-сервис нашего партнёра, который работает за пределами платформы. Заказ платформа приняла, но база так и не стала готовой, и внешнего адреса у неё нет. Нам нужен один адрес, только для этой базы».`,
      `${n.who.en} writes: “We ordered the database \`${n.app}\` with external access, so that our partner’s BI service, which runs outside the platform, can connect to it. The platform accepted the order, but the database never became ready and has no external address. We need one address, for this database only.”`,
    ),
    prepare: {
      async setup(s) {
        if (s.reached.includes(n.id)) return;
        if (!(await getJson(s, 'postgreses.apps.cozystack.io', '-n', n.ns, n.app))) {
          // Room in CPU for the instance and its init job, so that only the address is refused (the team's other
          // databases may already fill the quota after ticket 3).
          const t = await getJson(s, 'tenants.apps.cozystack.io', '-n', n.parentNs, n.tenant);
          await patchTenantCpu(s, n.parentNs, n.tenant, String(cores(t?.spec?.resourceQuotas?.cpu ?? '2') + 2));
          await createMissing(s, manifest);
        }
        await s.until(bi(`релиз postgres-${n.app} упирается в квоту адресов`, `the release postgres-${n.app} hits the quota of addresses`), async () => {
          const hr = await getJson(s, 'hr', '-n', n.ns, `postgres-${n.app}`);
          const r = (hr?.status?.conditions ?? []).find((x: { type: string }) => x.type === 'Ready');
          return r?.status === 'False' && /services\.loadbalancers/.test(r.message ?? '');
        }, 900_000);
      },
    },
    read: (c, since) => saw(c, since, /requested: services\.loadbalancers=1\b/) || saw(c, since, /services\.loadbalancers: \d+\/0\b/),
    fixed: (c) => {
      const a = appIn(c, 'Postgres', n.app, n.ns);
      const q = lbQuota(c);
      return ready(a) && a!.spec.external === true && !!address(c) && q !== undefined && Number(q) >= 1;
    },
    why: (c) => {
      const a = appIn(c, 'Postgres', n.app, n.ns);
      if (a && a.spec.external !== true) return bi(`У базы \`${n.app}\` выключен внешний доступ, а клиенту нужен адрес, к которому подключится сервис партнёра за пределами платформы.`, `External access of the database \`${n.app}\` is switched off, while the customer needs an address that the partner’s service outside the platform can connect to.`);
      if (c.tenants.some((t) => t.namespace === n.ns) && lbQuota(c) === undefined) return bi(`Ключ \`${LB}\` убран из квоты тенанта \`${n.tenant}\`, и адреса пула для этого тенанта теперь не считаются вовсе: он может занять их сколько угодно. Клиенту нужен один адрес, поэтому ограничение увеличивают, а не снимают.`, `The key \`${LB}\` is gone from the quota of the tenant \`${n.tenant}\`, and the pool’s addresses are no longer counted for this tenant at all: it can take as many as it likes. The customer needs one address, so the limit is raised, not removed.`);
      return undefined;
    },
    goal: bi(`Найдено, почему базе \`${n.app}\` не выдан внешний адрес, и у неё есть адрес из пула`, `You found why the database \`${n.app}\` got no external address, and it has an address from the pool`),
    hint: bi('Заказ принят, но база не готова. Посмотрите, чем закончилась установка её релиза, и сравните это с квотой тенанта: квота считает не только процессоры и память.', 'The order was accepted, but the database is not ready. Look at how its release’s installation ended, and compare that with the tenant’s quota: a quota counts more than CPUs and memory.'),
    answer: bi(`Релиз \`postgres-${n.app}\` не смог создать Service \`${svc}\` типа LoadBalancer, потому что квота тенанта \`${n.tenant}\` разрешает \`${LB}: 0\`. Это ограничение задано в объекте Tenant \`${n.tenant}\` в пространстве имён \`${n.parentNs}\`: увеличьте его на один адрес, и HelmRelease повторит установку сам.`, `The release \`postgres-${n.app}\` could not create the LoadBalancer Service \`${svc}\`, because the quota of the tenant \`${n.tenant}\` allows \`${LB}: 0\`. That limit is set in the Tenant object \`${n.tenant}\` in the namespace \`${n.parentNs}\`: raise it by one address, and the HelmRelease retries the installation by itself.`),
  };
}

// ── 13. «Наш домен перестал открываться после переезда» ──
// A tenant is published through the ingress of the nearest ancestor that has it switched on: the namespace label
// namespace.cozystack.io/ingress names that tenant (packages/apps/tenant/templates/namespace.yaml, transcripts/02:39,
// :124), and the ingress controller's Service `<tenant>-ingress-controller` there has the address from the pool
// (packages/extra/ingress/templates/nginx-ingress.yaml: fullnameOverride). The DNS records of a customer's domain
// are the domain owner's and point at that address (lesson trees of module 2). The cause is outside the platform:
// the ticket closes when the customer is told the address and nothing on the platform was changed for it.
// Added in review round 29.12.2026 (r03 ЭКС/37): row 12 of the lesson's table.

export interface DomainNames { id: string; ns: string; domain: string; who: Bi }
export function domainTicket(n: DomainNames): TicketDef {
  const key = `c2-tickets/${n.id}/address`;
  const ROOT = 'tenant-root';
  const labels = (c: CozyFacts) => c.tenants.find((t) => t.namespace === n.ns)?.nsLabels ?? {};
  const owner = (c: CozyFacts) => labels(c)['namespace.cozystack.io/ingress'];
  const controller = (ns: string) => `${ns.replace(/^tenant-/, '')}-ingress-controller`;
  const address = (c: CozyFacts, ns = ROOT) => (c.services ?? c.net?.services ?? []).find((s) => s.ns === ns && s.name === controller(ns))?.addresses.find(Boolean);
  const unchanged = (c: CozyFacts) => labels(c)['namespace.cozystack.io/host'] === n.domain && owner(c) === ROOT;
  return {
    row: 13, id: n.id, goldens: ['transcripts/02-tenants.txt', 'stand-c2-2026-12-24/01-tenant-tree-quotas.txt'],
    touches: [n.ns],
    title: bi('«Наш домен перестал открываться после переезда к новому регистратору»', '“Our domain stopped opening after we moved to a new registrar”'),
    message: bi(
      `${n.who.ru} пишет: «Вчера мы перенесли домен \`${n.domain}\` к новому регистратору, и с утра наши приложения по этому домену не открываются из интернета. Похоже, при переносе потерялась запись DNS для \`*.${n.domain}\`. Подскажите, на какой адрес её направить, чтобы всё открывалось, как раньше».`,
      `${n.who.en} writes: “Yesterday we moved the domain \`${n.domain}\` to a new registrar, and since this morning our applications on that domain do not open from the internet. It looks as if the DNS record for \`*.${n.domain}\` was lost in the move. Please tell us which address to point it at, so that everything opens as before.”`,
    ),
    prepare: {},
    blocks: [field(key, bi(`На какой адрес должна указывать запись DNS \`*.${n.domain}\`?`, `Which address should the DNS record \`*.${n.domain}\` point at?`), {
      placeholder: '192.168.100.…',
      accept: (v, f) => !!f && !!address(f.c) && v === address(f.c),
      right: bi('Это адрес ingress-контроллера тенанта `tenant-root`. Своего ingress у Nordline нет, поэтому тенант публикуется через ближайшего предка, у которого ingress включён, и этот контроллер принимает имена домена клиента по хосту тенанта.', 'It is the address of the ingress controller of the tenant `tenant-root`. Nordline has no ingress of its own, so the tenant is published through the nearest ancestor that has ingress switched on, and that controller takes the names of the customer’s domain by the tenant’s host.'),
      wrong: bi('Этот адрес не принадлежит ingress, через который публикуется тенант клиента. Сначала найдите, какой тенант называет метка ingress пространства имён клиента.', 'That address does not belong to the ingress the customer’s tenant is published through. First find which tenant the ingress label of the customer’s namespace names.'),
    })],
    labOnly: () => filled(key),
    // The goal checks the answer, not one command (p35 Рафаэль): the right address in the lab's field, or the
    // controller's Service with its address seen in an output (the exam has no field). The namespace label is
    // one way to find whose ingress it is, the Service of the root tenant's controller is another.
    read: (c, since) => { const a = address(c); return filled(key) || (!!a && saw(c, since, new RegExp(controller(ROOT)), new RegExp(a.replace(/\./g, '\\.')))); },
    fixed: (c) => unchanged(c) && !!address(c),
    why: (c) => {
      const l = labels(c);
      if (owner(c) === n.ns) return bi('Для Nordline включён собственный ingress: у тенанта появились свой контроллер и свой адрес из пула, хотя клиент просил только сказать, куда направить запись DNS. Верните тенанту прежние сервисы и назовите адрес ingress, через который он публиковался.', 'An ingress of its own is switched on for Nordline: the tenant got its own controller and its own address from the pool, although the customer only asked where to point the DNS record. Give the tenant its former services back and name the address of the ingress it was published through.');
      if (l['namespace.cozystack.io/host'] !== undefined && l['namespace.cozystack.io/host'] !== n.domain) return bi(`Хост тенанта клиента изменён на \`${l['namespace.cozystack.io/host']}\`, и адреса его приложений теперь строятся от другого домена. Клиенту нужен его прежний домен \`${n.domain}\`, а записи DNS этого домена ведёт он сам.`, `The host of the customer’s tenant was changed to \`${l['namespace.cozystack.io/host']}\`, and the addresses of its applications are now built from another domain. The customer needs its former domain \`${n.domain}\`, and the DNS records of that domain are its own to keep.`);
      return undefined;
    },
    goal: bi(`Найден ingress, через который публикуется тенант клиента, и клиенту назван адрес для записи \`*.${n.domain}\``, `You found the ingress the customer’s tenant is published through, and told the customer the address for the record \`*.${n.domain}\``),
    hint: bi('Имена домена клиента принимает ingress, через который публикуется его тенант. Узнайте, чей это ingress, и найдите его адрес; ничего на платформе для этого менять не нужно.', 'The names of the customer’s domain are taken by the ingress its tenant is published through. Find out whose ingress that is and find its address; nothing on the platform needs to change for that.'),
    answer: bi(`Метка \`namespace.cozystack.io/ingress\` пространства имён \`${n.ns}\` называет тенант, через ingress которого публикуется клиент. Адрес из пула есть у Service \`<имя>-ingress-controller\` в пространстве имён этого тенанта, а сервисы \`tenant-root\` видит администратор кластера.`, `The label \`namespace.cozystack.io/ingress\` of the namespace \`${n.ns}\` names the tenant whose ingress publishes the customer. The Service \`<name>-ingress-controller\` in that tenant’s namespace has the address from the pool, and the services of \`tenant-root\` are seen by the cluster administrator.`),
  };
}

// ── 11. The OVN alert, escalated ──

export interface OvnNames { id: string; lab: string; node: string; ip: string; db: string; sid: string; since: string }
export function ovnTicket(n: OvnNames): TicketDef {
  const escalation = (c: CozyFacts) => (c.tickets?.escalations ?? []).filter((e) => e.part === n.id);
  // The plunger labels the databases nb and sb, so the alert says «OVN sb member not connected» (r04 ФАК-4/m7-2).
  const db = /south|^sb$/i.test(n.db) ? 'sb' : /north|^nb$/i.test(n.db) ? 'nb' : n.db;
  // The alert names the address but not the node, so a copy of the alert does not pass: the record names the node and
  // one thing seen on the platform (r05 ПРА-5/3).
  const observed = /\b(Ready|NotReady|Running|Pending|CrashLoopBackOff|ovn-central|ovs-ovn|kube-ovn)\b/i;
  const good = (note: string) => note.length >= 40 && note.includes(n.node) && /OVN/i.test(note) && observed.test(note.replace(/OVNMemberNotConnected/g, ''));
  // What the learner read ties the address to the node: an output that holds both (get nodes -o wide, describe node).
  const looked = (c: CozyFacts, since: number) => calls(c, since, (k, x) => (readsResource(k, ['nodes', 'node', 'no']) || (k.ns === 'cozy-kubeovn' && readsResource(k, ['pods', 'pod', 'po']))) && x.out.includes(n.ip) && x.out.includes(n.node)).length > 0;
  const repair = (c: CozyFacts, since: number) => calls(c, since, (k, x) => x.exit === 0 && ((k.ns === 'cozy-kubeovn' && ['delete', 'rollout', 'scale', 'patch', 'edit'].includes(k.verb)) || (['drain', 'cordon'].includes(k.verb) && x.line.includes(n.node)))).length > 0 || c.nodes.some((x) => x.name === n.node && x.off);
  return {
    row: 11, id: n.id, goldens: ['stand-c2-2026-12-24/11-platform-alerts.txt'],
    touches: [],
    title: bi('Оповещение OVNMemberNotConnected', 'Alert OVNMemberNotConnected'),
    message: bi(
      `Это сообщение пришло не от клиента, а от мониторинга платформы, с ${n.since} UTC: \`[warning] OVNMemberNotConnected — OVN ${db} member not connected. Member ${n.sid} (ip=${n.ip}) reports no cluster connectivity.\` Правило срабатывает, когда участник кластера баз OVN (Northbound или Southbound) две минуты сообщает, что потерял связь с остальными участниками. Разберитесь, что вы можете проверить на уровне платформы, и решите, что делать с оповещением.`,
      `This message came not from a customer but from the platform’s monitoring, since ${n.since} UTC: \`[warning] OVNMemberNotConnected — OVN ${db} member not connected. Member ${n.sid} (ip=${n.ip}) reports no cluster connectivity.\` The rule fires when a member of the OVN database cluster (Northbound or Southbound) reports for two minutes that it has lost its connection to the other members. Work out what you can check at the platform level and decide what to do with the alert.`,
    ),
    prepare: {},
    blocks: [escalateForm(n.lab, n.id, bi('Какое оповещение и с какого времени, какой узел, что проверено и что видят клиенты на этом узле…', 'Which alert and since when, which node, what was checked and what customers on that node see…'))],
    read: looked,
    fixed: (c) => escalation(c).some((e) => good(e.note)),
    why: (c, since) => {
      if (repair(c, since)) return bi('Базы OVN и сеть узлов входят в системный пакет Kube-OVN, который сопровождает администратор платформы (курс «Администратор платформы»), и попытка починить их силами оператора платформы обращение не закрывает. От вас ему нужна запись того, что вы проверили.', 'The OVN databases and the nodes’ network belong to the system package Kube-OVN, which the platform administrator runs (the “Platform Administrator” course), and an attempt to repair them as the platform operator does not close the ticket. What the platform administrator needs from you is a record of what you checked.');
      const e = escalation(c).at(-1);
      if (e && !good(e.note)) return bi('Запись передана, но из неё администратор не поймёт, о каком узле речь, какое это оповещение и что вы увидели на платформе: адрес из оповещения ещё не называет узел. Назовите узел, оповещение и то, что вы проверили, и передайте запись ещё раз.', 'The record is handed over, but the platform administrator will not learn from it which node and which alert it is about and what you saw on the platform: the address from the alert does not name the node yet. Name the node, the alert and what you checked, and hand the record over again.');
      return undefined;
    },
    goal: bi('Оповещение передано администратору платформы с записью, в которой названы оповещение, узел и то, что вы проверили', 'The alert is handed to the platform administrator with a record that names the alert, the node and what you checked'),
    hint: bi('Оповещение называет адрес, а не узел. Узнайте, какой это узел и что на нём видно с уровня платформы, но чинить сеть узла не пытайтесь.', 'The alert names an address, not a node. Find out which node it is and what the platform level shows on it, but do not try to repair the node’s network.'),
    answer: bi(`Какой узел стоит за адресом \`${n.ip}\`, видно в широком списке узлов платформы, где у каждого узла указан его внутренний адрес. Посмотрите состояние этого узла и подов Kube-OVN на нём в \`cozy-kubeovn\` и передайте запись: оповещение и время, узел и адрес, что вы увидели.`, `The wide list of the platform’s nodes, which gives each node its internal address, shows which node has the address \`${n.ip}\`. Look at the state of that node and of the Kube-OVN pods on it in \`cozy-kubeovn\`, and hand over the record: the alert and its time, the node and its address, what you saw.`),
  };
}
