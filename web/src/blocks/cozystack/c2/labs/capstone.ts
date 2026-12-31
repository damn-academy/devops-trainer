// Lab c2.capstone «Новое подразделение» (the capstone of course C2;
// C2-DESIGN «Итоговый проект»). Vellum takes in a new department, Logistics:
// the platform team has created the tenant logistics with its quota, and the
// department brought its database ledger and its scanning machine scanner. As
// the platform administrator the learner builds the department's tree, gives
// four people their access through Keycloak, adds one image for the
// warehouse, puts the database on nightly backups and checks a restore into a
// copy, orders the department's tenant cluster and upgrades it, frees a node
// for the platform administrator and writes the handover note for the next
// shift (C2-DESIGN: the learner orders the cluster and checks one restore,
// review round 29.12.2026 r05 ПРА-1/2). The parts have no step-by-step
// commands; their hints name the module where the subject was taught.
// Sources, as in the module labs:
// - the tree and the refusal of a child too big for its parent's remainder:
//   golden stand-c2-2026-12-24/01; quota.go:120–194 (lab c2.tenant-tree);
// - four groups per tenant and KeycloakRealmUser.spec.groups: goldens 02, 09
//   (lab c2.onboard-team);
// - the image collection with one image: golden 08 (lab c2.catalog);
// - a Plan's cron in UTC, cozy-default, the first BackupJob: workshop-2026-12-
//   23/14-plan-utc.txt, golden 03 (lab c2.backup-policy);
// - a restore into a copy named in targetApplicationRef: workshop-2026-12-23/
//   09-backup-restore.txt (lab c2.restore-deleted);
// - the upgrade, control plane first, surge 1: golden 04 (lab
//   c2.cluster-upgrade);
// - a drain moves a machine by live migration when the tenant quota holds a
//   second launcher pod: stand-luks-2026-12-24/05 (lab c2.drain-vms).

import { clear, h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts, PrepareStep } from '../../../../engine/cozystack-kw/lab-types';
import type { WorkshopWidget } from '../../../../engine/workshop/types';
import { SYSTEM_BUCKET } from '../../c1/labs/backup-orders';
import { DRAIN_NODE, VELLUM_FOR_EXAM, alpineCollection, alpineDisk, askedFor, cirrosDisk, machineOnNode, migratedOff, poolRefusal, upgraded } from './exam-tasks';
import { VDI_FILE, withoutBootCollection } from './catalog';
import { filled, submit, type FieldSpec } from './field';
import { cores, groupsOf, realmUser, tenantYaml } from './tickets/kit';
import { quotaNumber } from '../../../../engine/cozystack-kw/facts-c2';
import { TENANT_VELLUM, VELLUM, untilAppReady } from './vellum';

const ID = 'c2.capstone';
export const LOGISTICS = `${VELLUM}-logistics`;
const WAREHOUSE = `${LOGISTICS}-warehouse`;
const ROUTING = `${LOGISTICS}-routing`;
const CLUSTER = 'routes';
const VM = 'scanner';
const DISK = 'base';

/** Logistics' quota: the cluster routes takes about 30 CPUs (golden 04), the machine and its migration 2, the children 6. */
const TENANT_LOGISTICS = tenantYaml(VELLUM, 'logistics', '  resourceQuotas:\n    cpu: "60"\n    memory: 120Gi\n    storage: 400Gi\n');

const LEDGER = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ledger
  namespace: ${LOGISTICS}
spec:
  replicas: 1
  size: 2Gi
`;
const SEED: PrepareStep = { sql: { cluster: `${LOGISTICS}/postgres-ledger`, sql: "CREATE TABLE IF NOT EXISTS entries (id int, item text); INSERT INTO entries SELECT * FROM (VALUES (1, 'pallet'), (2, 'crate'), (3, 'van')) v WHERE NOT EXISTS (SELECT 1 FROM entries);" } } as PrepareStep;

export const PEOPLE = [
  { user: 'irina', email: 'irina@vellum.example.org', group: `${LOGISTICS}-admin` },
  { user: 'mark', email: 'mark@vellum.example.org', group: `${WAREHOUSE}-admin` },
  { user: 'leo', email: 'leo@vellum.example.org', group: `${LOGISTICS}-use` },
  { user: 'kemal', email: 'kemal@routing-partner.example.net', group: `${ROUTING}-admin` },
] as const;

// ── checks ──

const tenantOf = (c: CozyFacts, ns: string) => c.tenants.find((x) => x.namespace === ns);
export const treeBuilt = (c: CozyFacts) => {
  const w = tenantOf(c, WAREHOUSE);
  const r = tenantOf(c, ROUTING);
  // All three values of the quota the part asks for (r06 ЗАД-3/1: memory and storage were not compared).
  const sized = (t: NonNullable<typeof w>, cpu: number, memory: string, storage: string) => cores(t.quotas.cpu) === cpu
    && quotaNumber('memory', String(t.quotas.memory ?? '0')) === quotaNumber('memory', memory) && quotaNumber('storage', String(t.quotas.storage ?? '0')) === quotaNumber('storage', storage);
  return !!w && w.ready && w.parentNs === LOGISTICS && sized(w, 4, '8Gi', '40Gi')
    && !!r && r.ready && r.parentNs === LOGISTICS && sized(r, 2, '4Gi', '20Gi') && String(r.quotas.pods ?? '') === '10';
};
export const peoplePlaced = (c: CozyFacts) => PEOPLE.every((p) => { const g = groupsOf(c, p.user); return g.length === 1 && g[0] === p.group; });
/**
 * Kemal must not see the rest of the department: a question as him, with his group, about the department or the
 * warehouse, answered no, shows it; a question about routing alone shows only what he may (review round 30.12.2026,
 * r05 ПРА-5/5, closing the part left open on 29.12).
 */
const KEMAL = PEOPLE[3];
export const kemalShutOut = (c: CozyFacts) => (c.accessChecks ?? []).some((a) => a.via === 'can-i' && (a.user === KEMAL.user || a.user === KEMAL.email || a.user.endsWith(`#${KEMAL.user}`))
  && a.groups.includes(KEMAL.group) && (a.namespace === LOGISTICS || a.namespace.startsWith(`${LOGISTICS}-`)) && !a.namespace.startsWith(ROUTING) && !a.allowed);
export const peopleChecked = (c: CozyFacts) => peoplePlaced(c) && PEOPLE.every((p) => askedFor(c, p, p.group, LOGISTICS)) && kemalShutOut(c);

const daily = (cron: string) => {
  const f = cron.trim().split(/\s+/);
  if (f.length !== 5 || f.slice(2).some((x) => x !== '*') || !/^\d+$/.test(f[0]) || !/^\d+$/.test(f[1])) return undefined;
  return { minute: Number(f[0]), hour: Number(f[1]) };
};
const plans = (c: CozyFacts) => (c.plans ?? []).filter((p) => p.namespace === LOGISTICS && p.kind === 'Postgres' && p.app === 'ledger');
export const nightly = (c: CozyFacts) => plans(c).some((p) => { const d = daily(p.cron); return p.backupClassName === 'cozy-default' && p.scheduleType === 'cron' && d?.hour === 23 && d.minute === 0; });
/** The test restore: a RestoreJob into the copy ledger-check succeeded, the copy holds the three entries, and ledger itself was not restored over. */
export const COPY = 'ledger-check';
const entries = (c: CozyFacts, app: string) => { const t0 = c.sql[`${LOGISTICS}/postgres-${app}`] ?? {}; return Math.max(t0.entries ?? 0, ...Object.entries(t0).filter(([k]) => k.endsWith('.entries')).map(([, v]) => v)); };
const overLedger = (c: CozyFacts) => (c.restoreJobs ?? []).some((j) => j.namespace === LOGISTICS && (j.target === '' || j.target === 'ledger'));
export const restoreChecked = (c: CozyFacts) => (c.restoreJobs ?? []).some((j) => j.namespace === LOGISTICS && j.target === COPY && j.phase === 'Succeeded')
  && c.apps.some((a) => a.kind === 'Postgres' && a.ns === LOGISTICS && a.name === COPY && a.ready?.status === 'True') && entries(c, COPY) === 3 && !overLedger(c);
/** The cluster routes and its node group were ordered by the learner and run (golden 04). */
export const clusterUp = (c: CozyFacts) => { const cl = (c.clusters ?? []).find((x) => x.name === CLUSTER && x.ns === LOGISTICS); return !!cl?.versions?.controlPlaneReady && (cl.versions.pools.find((p) => p.name === `${CLUSTER}-workers`)?.ready ?? 0) >= 1; };
export const firstCopy = (c: CozyFacts) => (c.backupJobs ?? []).some((j) => j.namespace === LOGISTICS && j.kind === 'Postgres' && j.app === 'ledger' && j.backupClassName === 'cozy-default' && j.phase === 'Succeeded');

// ── the handover note ──

/**
 * The key points the next shift needs. Each point is a name tied to its value
 * within one sentence (r06 ЗАД-11/1: a bare «4» and «2» anywhere, a time without
 * its zone, names without levels were accepted), and a refusal names the topic
 * of a missing point, not the ready line to paste.
 */
const sentences = (v: string) => v.split(/(?<=[.!?;])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
/** Some sentence of the note holds the name and passes the value's pattern. */
const near = (v: string, name: RegExp, value: RegExp) => sentences(v).some((x) => name.test(x) && value.test(x));
const LEVEL = /\b(super-admin|admin|use|view)\b|администр|разработ|просмотр|только смотр|full|developer|read-only/i;
/**
 * Persona p34 Горан (31.12.2026): a full note was accepted on a fresh platform where no part was done, and a wrong
 * value (the backup time, v1.34, a closed node) was reported as «not said». Each point now also names its topic
 * (`mentioned`: the note speaks of it, rightly or not) and the goals of the part whose result it reports (`goals`):
 * a note is accepted only when the platform holds what it says.
 */
export const NOTE_POINTS: { label: Bi; test: (v: string) => boolean; mentioned: (v: string) => boolean; goals: string[]; topic: Bi }[] = [
  { label: bi('какие дочерние тенанты созданы и с какими квотами', 'which child tenants were created and with which quotas'),
    test: (v) => near(v, /warehouse/i, /\b4\b/) && near(v, /routing/i, /\b2\b/), mentioned: (v) => /warehouse|routing/i.test(v), goals: ['tree'], topic: bi('тенанты `warehouse` и `routing`', 'the tenants `warehouse` and `routing`') },
  { label: bi('кто какой доступ получил', 'who got which access'),
    test: (v) => PEOPLE.every((p) => near(v, new RegExp(`\\b${p.user}\\b`, 'i'), LEVEL)) && near(v, /\bkemal\b/i, /routing/i),
    mentioned: (v) => PEOPLE.some((p) => new RegExp(`\\b${p.user}\\b`, 'i').test(v)), goals: ['placed'], topic: bi('доступ сотрудников «Логистики»', 'the access of the Logistics staff') },
  // The plan's cron is read in UTC: 23:00 UTC is 02:00 at UTC+3, so 02:00 counts only next to its zone. A CRON_TZ=
  // zone never fires on v1.8.0: the backup controller's image has no time zone database (stand-c2-2026-12-30/09).
  { label: bi('когда и в каком классе копируется база', 'when and in which class the database is backed up'),
    test: (v) => near(v, /\bledger\b/i, /cozy-default/i) && near(v, /ledger|cozy-default|копи|backup/i, /23:00\s*(UTC|по UTC)|0 23 \* \* \*|02:00\s*(по\s*)?(UTC\s*\+\s*3|UTC\+3)/i),
    mentioned: (v) => near(v, /ledger|cozy-default|копи|backup/i, /\d{1,2}:\d{2}|\d+ \d+ \* \* \*/), goals: ['plan'], topic: bi('ночное копирование базы `ledger`', 'the nightly backups of the database `ledger`') },
  { label: bi('на какой версии теперь кластер', 'which version the cluster runs now'), test: (v) => near(v, /routes/i, /1\.35/),
    mentioned: (v) => near(v, /routes|кластер|cluster/i, /v?1\.\d\d/), goals: ['upgraded'], topic: bi('кластер `routes` на версии v1.35', 'the cluster `routes` on v1.35') },
  { label: bi('что стало с освобождённым узлом', 'what became of the node that was freed'),
    // The restore meaning only: a bare «again» or «снова» also fits «srv2 failed again» (review round 30.12.2026, v09-13 Н-3).
    test: (v) => near(v, /srv2/i, /возвращ|снова (в работ|принима|открыт)|в работ|принимает|открыт|uncordon|back in(to)? service|returned (to|into) (service|work)|re-?opened|open(ed)? again|schedulable|takes pods|accepts pods/i),
    mentioned: (v) => /srv2/i.test(v), goals: ['back'], topic: bi('узел `srv2`, возвращённый в работу', 'the node `srv2` back in service') },
];
/** The points the platform does not hold yet: their parts' goals are not reached. Without facts (unit tests) nothing is checked. */
const notOnPlatform = (f: CozyStepFacts | null) => (f ? NOTE_POINTS.filter((p) => p.goals.some((g) => !f.done.has(g))) : []);

export const NOTE_KEY = 'c2-capstone-handover';
export const NOTE_SPEC: FieldSpec = {
  accept: (v, f) => NOTE_POINTS.every((p) => p.test(v)) && !notOnPlatform(f).length,
  right: bi('Запись называет всё, что нужно следующей смене.', 'The note names everything the next shift needs.'),
  wrong: (v, f) => {
    const missing = NOTE_POINTS.filter((p) => !p.test(v) && !p.mentioned(v)).map((p) => p.label);
    const wrong = NOTE_POINTS.filter((p) => !p.test(v) && p.mentioned(v)).map((p) => p.label);
    const absent = notOnPlatform(f).filter((p) => p.test(v)).map((p) => p.topic);
    const parts: { ru: string; en: string }[] = [];
    if (missing.length) parts.push({ ru: `в записи не сказано, ${missing.map((m) => m.ru).join('; ')}`, en: `the note does not say ${missing.map((m) => m.en).join('; ')}` });
    if (wrong.length) parts.push({ ru: `в записи неверно указано, ${wrong.map((m) => m.ru).join('; ')}`, en: `the note gets wrong ${wrong.map((m) => m.en).join('; ')}` });
    if (absent.length) parts.push({ ru: `запись описывает то, чего на платформе пока нет: ${absent.map((m) => m.ru).join(', ')}`, en: `the note describes what the platform does not hold yet: ${absent.map((m) => m.en).join(', ')}` });
    const cap = (x: string) => `${x.charAt(0).toUpperCase()}${x.slice(1)}.`;
    return bi(parts.map((x) => cap(x.ru)).join(' '), parts.map((x) => cap(x.en)).join(' '));
  },
};

const UI = {
  check: bi('Проверить запись', 'Check the note'),
  empty: bi('Напишите запись для следующей смены и нажмите «Проверить запись».', 'Write the note and press “Check the note”.'),
  // p34 Горан: «Запись принята: в ней названо всё… Запись называет всё…» said one thing twice; the field's own text follows.
  right: bi('Запись принята.', 'The note is accepted.'),
  wrong: bi('Запись пока не принята.', 'The note is not accepted yet.'),
};

/** A handover note in a part's text: a free text checked by key points, with the answer field's `submit` and `filled` (field.ts). */
export function noteField(key: string, question: Bi, spec: FieldSpec): WorkshopWidget & { field: { key: string; spec: FieldSpec } } {
  return {
    field: { key, spec },
    widget(ctx) {
      let last: CozyStepFacts | null = null;
      const note = h('p.ws-an-note', { 'aria-live': 'polite' }, t(UI.empty));
      const area = h('textarea.ws-an-input', { rows: '8', 'aria-label': t(question), spellcheck: 'true', 'data-field': key }) as HTMLTextAreaElement;
      const button = h('button.ws-an-tab', { type: 'button' }, t(UI.check)) as HTMLButtonElement;
      button.addEventListener('click', () => {
        const v = area.value.trim();
        clear(note);
        if (!v) { note.append(t(UI.empty)); return; }
        const ok = submit(key, spec, v, last);
        const said = ok ? (typeof spec.right === 'function' ? spec.right(last) : spec.right) : (typeof spec.wrong === 'function' ? spec.wrong(v, last) : spec.wrong);
        // `code` spans as code, as the answer field does (field.ts).
        note.append(...`${t(ok ? UI.right : UI.wrong)} ${t(said)}`.split(/(`[^`]+`)/).filter((x) => x !== '').map((x) => (x.length > 1 && x.startsWith('`') && x.endsWith('`') ? h('code', {}, x.slice(1, -1)) : x)));
      });
      ctx.subscribe((f) => { last = f as CozyStepFacts; });
      return h('figure.ws-anatomy', { 'data-widget': 'note' }, h('figcaption.ws-an-title', {}, t(question)), area, h('div.ws-an-tabs', {}, button), note);
    },
  };
}

const NOTE = noteField(NOTE_KEY, bi('Запись для следующей смены', 'The note for the next shift'), NOTE_SPEC);

const wrongChild = (f: CozyStepFacts) => {
  const flat = ['warehouse', 'routing'].find((n) => tenantOf(f.c, `${VELLUM}-${n}`));
  return flat ? bi(`Тенант \`${flat}\` создан в \`${VELLUM}\` и стал дочерним тенантом \`vellum\`, а не \`logistics\`: родителя задаёт пространство имён заказа.`, `The tenant \`${flat}\` was created in \`${VELLUM}\` and became a child tenant of \`vellum\` rather than of \`logistics\`: the namespace of the order sets the parent.`) : undefined;
};

export const capstoneLab: CozyLab = {
  id: ID,
  title: bi('Итоговый проект «Новое подразделение»', 'Capstone: a new department'),
  intro: bi(
    'В «Веллум» переходит подразделение «Логистика». Платформенная команда уже завела ему тенант `logistics`, а подразделение принесло свою базу и машину. За смену вы строите его дерево, раздаёте доступ, добавляете образ для склада, ставите базу на ночное копирование и проверяете восстановление, заказываете кластер подразделения и обновляете его, освобождаете узел для администратора платформы и пишете запись для следующей смены.',
    'The Logistics department is moving to Vellum. The platform team has already set up the tenant `logistics` for it, and the department brought its database and a machine. In one shift you build its tree, hand out access, add an image for the warehouse, put the database on nightly backups and check a restore, order the department’s cluster and upgrade it, free a node for the platform administrator and write the note for the next shift.',
  ),
  identity: 'platform-admin',
  panel: 'terminal',
  platform: 'own',
  preparePatches: [
    { resource: 'tenants.apps.cozystack.io', name: 'root', namespace: 'tenant-root', patch: { spec: { seaweedfs: true } } },
    // golden 06: OIDC is turned on with authentication.oidc.enabled in the platform Package.
    { resource: 'packages.cozystack.io', name: 'cozystack.cozystack-platform', patch: { spec: { components: { platform: { values: { authentication: { oidc: { enabled: true } } } } } } } },
  ],
  prepare: [
    TENANT_VELLUM,
    VELLUM_FOR_EXAM,
    TENANT_LOGISTICS,
    ...SYSTEM_BUCKET,
    LEDGER,
    cirrosDisk(LOGISTICS, VM),
    { wait: { args: ['hr', '-n', 'cozy-keycloak', 'keycloak-configure'], match: '\\sTrue\\s', timeoutSec: 900 } } as PrepareStep,
    { wait: { args: ['keycloakrealmgroups', '-n', LOGISTICS], match: `${LOGISTICS}-admin\\s+OK`, timeoutSec: 300 } } as PrepareStep,
    ...PEOPLE.map((p) => realmUser(p.user, p.email, [])),
    SEED,
  ],
  files: { 'vdi.yaml': VDI_FILE },
  async setup(s) {
    // The warehouse's image goal wants a collection of one image: the boot's sixteen go first.
    await withoutBootCollection(s);
    await untilAppReady(s, 'postgreses', 'ledger', LOGISTICS, 600_000);
    if (!s.reached.includes('moved')) await machineOnNode(s, LOGISTICS, VM, 'u1.medium');
  },
  sample: {
    command: 'kubectl get tenants.apps.cozystack.io -A',
    // The columns and the version of transcripts/02-tenants.txt:87–91 (Cozystack 1.8.0, review round 30.12.2026, r04 f5/4).
    output: 'NAMESPACE       NAME        READY   WORKLOADS   AGE   VERSION\ntenant-root     root        True    <none>      12d   9aa47a033229\ntenant-root     vellum      True    <none>      12d   9aa47a033229\ntenant-vellum   logistics   True    <none>      4m    9aa47a033229',
  },
  parts: [
    {
      id: 'tree',
      title: bi('Дерево подразделения', 'The department’s tree'),
      minutes: '0–20',
      body: [
        bi(
          'Внутри «Логистики» работают две команды. Складу нужен свой тенант `warehouse` на 4\u00a0процессора, 8\u00a0ГиБ памяти и 40\u00a0ГиБ хранилища. Подрядчику, который пишет для подразделения расчёт маршрутов, нужен тенант `routing` на 2\u00a0процессора, 4\u00a0ГиБ памяти, 20\u00a0ГиБ хранилища и не больше 10\u00a0подов. Оба тенанта будут дочерними тенантами `logistics`, и их квоты берутся из пула подразделения.',
          'Two teams work inside Logistics. The warehouse needs a tenant of its own, `warehouse`, with 4 CPUs, 8\u00a0GiB of memory and 40\u00a0GiB of storage. The contractor who writes route planning for the department needs the tenant `routing` with 2 CPUs, 4\u00a0GiB of memory, 20\u00a0GiB of storage and no more than 10 pods. Both tenants are child tenants of `logistics`, and their quotas come out of the department’s pool.',
        ),
      ],
      goals: [{
        id: 'tree',
        text: bi('Тенанты `warehouse` и `routing` готовы под `logistics` с заданными квотами', 'The tenants `warehouse` and `routing` are ready under `logistics` with the quotas asked'),
        hint: bi('Дерево тенантов и квоты разбирались в модулях 2 и 3: родителя задаёт пространство имён заказа, а лимит подов задаётся в тех же `resourceQuotas`.', 'The tenant tree and quotas were covered in modules 2 and 3: the namespace of the order sets the parent, and the pod limit goes into the same `resourceQuotas`.'),
        why: wrongChild,
        check: (f) => treeBuilt(f.c),
      }],
    },
    {
      id: 'people',
      title: bi('Доступ для людей подразделения', 'Access for the department’s people'),
      minutes: '20–40',
      body: [
        bi(
          'Отдел кадров завёл в Keycloak четырёх человек без групп. Ирина (`irina`) руководит «Логистикой» и администрирует всё подразделение. Марк (`mark`) администрирует только склад. Лео (`leo`) работает с приложениями подразделения, но не администрирует их. Кемаль (`kemal`) из компании-подрядчика администрирует только `routing` и не должен видеть остальное подразделение. Добавьте каждого ровно в одну группу и проверьте права каждого вопросом к API-серверу в тенантах подразделения.',
          'HR has set up four people in Keycloak without groups. Irina (`irina`) leads Logistics and administers the whole department. Mark (`mark`) administers the warehouse only. Leo (`leo`) works with the department’s applications but does not administer them. Kemal (`kemal`) from the contractor company administers `routing` only and must not see the rest of the department. Put each of them into exactly one group and check each person’s permissions by asking the API server in the department’s tenants.',
        ),
      ],
      goals: [
        {
          id: 'placed',
          text: bi('Каждый из четырёх в одной группе своего уровня и своего тенанта', 'Each of the four is in one group of their level and their tenant'),
          hint: bi('Группы тенантов и объекты KeycloakRealmUser разбирались в модуле 4. Группа тенанта действует и во всех его потомках.', 'Tenant groups and KeycloakRealmUser objects were covered in module 4. A tenant’s group applies in all its descendants too.'),
          why: (f) => (groupsOf(f.c, 'kemal').some((g) => g.startsWith(`${LOGISTICS}-`) && !g.startsWith(ROUTING)) ? bi('Группа `tenant-vellum-logistics-*` действует во всём подразделении, поэтому Кемаль увидит и склад. Ему нужна группа самого `routing`.', 'A group `tenant-vellum-logistics-*` applies in the whole department, so Kemal would see the warehouse too. He needs a group of `routing` itself.') : undefined),
          check: (f) => peoplePlaced(f.c),
        },
        {
          id: 'checked',
          text: bi('Права каждого проверены командой `kubectl auth can-i` в тенантах подразделения', 'Each person’s permissions are checked with `kubectl auth can-i` in the department’s tenants'),
          hint: bi('Спросите `kubectl auth can-i` от имени каждого: выбрав его в списке ролей над терминалом или с ключами `--as` и `--as-group`.', 'Ask `kubectl auth can-i` as each person: by picking them in the role list above the terminal or with the flags `--as` and `--as-group`.'),
          check: (f) => peopleChecked(f.c),
          why: (f) => (peoplePlaced(f.c) && PEOPLE.every((p) => askedFor(f.c, p, p.group, LOGISTICS)) && !kemalShutOut(f.c)
            ? bi('Права Кемаля проверены только там, где он работает. Задание требует ещё, чтобы он не видел остального подразделения: спросите от его имени о тенанте `logistics` или `warehouse` и убедитесь, что ответ — `no`.', 'Kemal’s permissions are checked only where he works. The task also asks that he must not see the rest of the department: ask as him about the tenant `logistics` or `warehouse` and make sure the answer is `no`.')
            : undefined),
        },
      ],
    },
    {
      id: 'image',
      title: bi('Образ для склада', 'An image for the warehouse'),
      minutes: '40–60',
      body: [
        bi(
          'Складу нужен готовый образ Alpine 3.21 для терминалов. Включите на платформе коллекцию образов с одним образом `alpine-3.21`, а не со всеми шестнадцатью образами чарта, и закажите в `warehouse` диск `base` из этого образа. Объект Package со списком из одного образа лежит в домашней папке в файле `vdi.yaml`. Релиз платформы сохранит этот список, только если объект создан до того, как пакет внесли в список включённых пакетов платформы; иначе релиз создаст Package сам, со всеми образами чарта.',
          'The warehouse needs a ready Alpine 3.21 image for its terminals. Turn on the platform’s image collection with the one image `alpine-3.21` rather than all sixteen images of the chart, and order the disk `base` from this image in `warehouse`. A Package object with a list of one image is in the file `vdi.yaml` in the home folder. The platform release keeps this list only if the object is created before the package goes into the platform’s list of enabled packages; otherwise the release creates the Package itself, with all the chart’s images.',
        ),
      ],
      goals: [{
        id: 'image',
        text: bi('Коллекция образов включена с одним образом, и диск `base` из него готов', 'The image collection is on with one image, and the disk `base` from it is ready'),
        // p34 Горан: «the release cannot take it over yet» was unclear without lesson 30, and since fx-p31 the release adopts the object without hand-written metadata (stand-c2-2026-12-30/02).
        hint: bi('Включение пакета со своим списком разбиралось в модуле 5: сначала создают Package из `vdi.yaml`, затем вносят пакет в `bundles.enabledPackages` пакета платформы.', 'Turning a package on with a list of your own was covered in module 5: first create the Package from `vdi.yaml`, then add the package to `bundles.enabledPackages` of the platform package.'),
        check: (f) => alpineCollection(f.c) && alpineDisk(f.c, WAREHOUSE, DISK)?.ready?.status === 'True',
      }],
    },
    {
      id: 'backups',
      title: bi('Ночные копии бухгалтерской базы', 'Nightly backups of the ledger database'),
      minutes: '60–90',
      body: [
        bi(
          'База `ledger` пока не копируется. Подразделение просит копию каждую ночь в 02:00 по своему времени, а его часовой пояс UTC+3. Поставьте базу на такое расписание в классе платформы и, не дожидаясь ночи, закажите первую копию сразу, чтобы убедиться, что она проходит. Копия, из которой ни разу не восстанавливали, ещё ничего не обещает, поэтому восстановите первую копию в отдельную базу `ledger-check` рядом с рабочей и проверьте, что в ней лежат все три записи таблицы `entries`. Саму `ledger` трогать нельзя.',
          'The database `ledger` is not backed up yet. The department asks for a backup every night at 02:00 its local time, and it is in the UTC+3 zone. Put the database on that schedule in the platform’s class and, without waiting for the night, order the first backup right away to make sure it goes through. A backup nobody has ever restored from promises nothing yet, so restore the first backup into a separate database `ledger-check` next to the live one and check that it holds all three rows of the table `entries`. Do not touch `ledger` itself.',
        ),
      ],
      goals: [
        {
          id: 'plan',
          text: bi('План копирования `ledger` в классе `cozy-default` срабатывает в 02:00 по UTC+3', 'The backup plan of `ledger` in the class `cozy-default` fires at 02:00 UTC+3'),
          hint: bi('Планы копирования разбирались в модуле 6. Расписание плана читается в UTC.', 'Backup plans were covered in module 6. A plan’s schedule is read in UTC.'),
          check: (f) => nightly(f.c),
        },
        {
          id: 'copy',
          text: bi('Первая копия `ledger` прошла', 'The first backup of `ledger` went through'),
          hint: bi('Первую копию не ждут до ночи: её заказывают сразу объектом BackupJob в том же классе.', 'Do not wait for the night: order the first backup right away with a BackupJob in the same class.'),
          check: (f) => firstCopy(f.c),
        },
        {
          id: 'restored',
          text: bi('Первая копия восстановлена в `ledger-check`, и в ней три записи, а `ledger` не тронута', 'The first backup is restored into `ledger-check` with its three rows, and `ledger` is untouched'),
          hint: bi('Восстановление в отдельную базу разбиралось в модуле 6: сначала заказывают пустую базу, а потом называют её целью восстановления.', 'A restore into a separate database was covered in module 6: the empty database is ordered first and then named as the restore’s target.'),
          why: (f) => (overLedger(f.c) ? bi('Восстановление направлено в саму `ledger`: стратегия удаляет кластер цели и восстанавливает его из копии, а просили проверить копию рядом с рабочей базой.', 'The restore targets `ledger` itself: the strategy deletes the target’s cluster and recovers it from the backup, while the task was to check the backup next to the live database.') : undefined),
          check: (f) => restoreChecked(f.c),
        },
      ],
    },
    {
      id: 'upgrade',
      title: bi('Кластер маршрутов', 'The routes cluster'),
      minutes: '90–125',
      body: [
        bi(
          'Подрядчик сдаёт расчёт маршрутов на `v1.34`, поэтому подразделению нужен в `logistics` кластер Kubernetes `routes` на этой версии с двумя репликами control plane и группой рабочих узлов `routes-workers` типа `u1.medium` от одного до двух узлов, в которой версия указана явно. Закажите кластер и дождитесь, пока он и его узел станут готовы. До конца недели кластер нужно перевести на `v1.35`: обновите его так, чтобы работа подразделения не прерывалась и ни один узел не остался на старой версии.',
          'The contractor delivers route planning on `v1.34`, so the department needs a Kubernetes cluster `routes` in `logistics` on that version, with two control plane replicas and a worker node group `routes-workers` of type `u1.medium` with one to two nodes, which sets its version explicitly. Order the cluster and wait until it and its node are ready. By the end of the week the cluster has to move to `v1.35`: upgrade it so that the department’s work is not interrupted and no node stays on the old version.',
        ),
      ],
      goals: [{
        id: 'ordered',
        text: bi('Кластер `routes` с группой `routes-workers` заказан в `logistics` и работает', 'The cluster `routes` with the group `routes-workers` is ordered in `logistics` and runs'),
        hint: bi('Заказ кластера и его группы узлов разбирался в модуле 9: это два приложения, `Kubernetes` и `KubernetesNodes`.', 'Ordering a cluster and its node group was covered in module 9: these are two applications, `Kubernetes` and `KubernetesNodes`.'),
        check: (f) => clusterUp(f.c),
      }, {
        id: 'upgraded',
        text: bi('Control plane и все узлы `routes` работают на v1.35.6, и узлы заменены с запасом', 'The control plane and every node of `routes` run v1.35.6, and the nodes were replaced with a surge'),
        hint: bi('Порядок обновления разбирался в модуле 9: сначала control plane, потом группа узлов.', 'The order of an upgrade was covered in module 9: the control plane first, then the node group.'),
        why: (f) => (/is ahead of parent cluster/.test(poolRefusal(f.c, LOGISTICS, CLUSTER)) ? bi('Чарт группы узлов отказал: группа не может обогнать control plane. Сначала обновите сам кластер.', 'The node group’s chart refused: a node group may not run ahead of its control plane. Upgrade the cluster itself first.') : undefined),
        check: (f) => upgraded(f.c, LOGISTICS, CLUSTER).nodes,
      }],
    },
    {
      id: 'drain',
      title: bi('Узел для администратора платформы', 'A node for the platform administrator'),
      minutes: '125–140',
      body: [
        bi(
          'Администратор платформы закрывает `srv2` на замену диска и сам переносит с него поды платформы и баз данных по своему плану. На узле работает машина `scanner` подразделения, и её работа не должна прерываться. Закройте узел для новых подов и перенесите с него машину. Администратор платформы закончит замену диска, пока машина переезжает, поэтому, когда машина переедет, верните узел в работу.',
          'The platform administrator is taking `srv2` out of service to replace a disk and moves the platform and database pods off it according to their own plan. The department’s machine `scanner` runs on the node, and its work must not be interrupted. Cordon the node and move the machine off it. The platform administrator finishes replacing the disk while the machine moves, so once the machine has moved, put the node back into service.',
        ),
      ],
      goals: [
        {
          id: 'moved',
          text: bi('Машина `scanner` переехала с `srv2` живой миграцией', 'The machine `scanner` moved off `srv2` by live migration'),
          hint: bi('Обслуживание узлов разбиралось в модуле 10: `cordon` только закрывает узел, а без остановки машину переносит живая миграция, которую запускает вытеснение при `drain` или заказ VirtualMachineInstanceMigration.', 'Node maintenance was covered in module 10: `cordon` only cordons the node, and a machine is moved without stopping by a live migration, which an eviction during `drain` or an ordered VirtualMachineInstanceMigration starts.'),
          check: (f) => migratedOff(f.c, LOGISTICS, VM),
        },
        {
          id: 'back',
          text: bi('Узел `srv2` снова принимает поды', 'The node `srv2` takes pods again'),
          hint: bi('Узел, с которого всё вытеснили, остаётся закрытым для новых подов, пока его не откроют.', 'A node everything was evicted from stays cordoned until it is uncordoned.'),
          check: (f) => f.done.has('moved') && f.c.nodes.find((n) => n.name === DRAIN_NODE)?.unschedulable === false,
        },
      ],
    },
    {
      id: 'handover',
      title: bi('Запись для следующей смены', 'The note for the next shift'),
      minutes: '140–150',
      body: [
        bi(
          'Смена кончается, и следующей смене нужно знать, что вы сделали для «Логистики». Напишите запись так, чтобы коллега, который не видел вашей работы, понял, какие тенанты появились и с какими квотами, кто какой доступ получил, когда и в каком классе копируется база, на какой версии кластер и что стало с узлом.',
          'The shift is ending, and the next shift needs to know what you did for Logistics. Write the note so that a colleague who did not see your work understands which tenants appeared and with which quotas, who got which access, when and in which class the database is backed up, which version the cluster runs and what happened to the node.',
        ),
        NOTE,
      ],
      goals: [{
        id: 'note',
        text: bi('Запись называет всё, что нужно следующей смене', 'The note names everything the next shift needs'),
        hint: bi('Запись проверяется по ключевым пунктам: тенанты и их квоты, люди, расписание и класс копий, версия кластера и узел.', 'The note is checked by key points: the tenants and their quotas, the people, the backup schedule and class, the cluster version and the node.'),
        check: () => filled(NOTE_KEY),
      }],
    },
  ],
};
