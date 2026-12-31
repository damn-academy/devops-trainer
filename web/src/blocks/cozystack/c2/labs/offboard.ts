// Lab c2.offboard «Отключить клиента» (module 2, lesson
// cozystack-platform-operator.lab-offboard; C2-DESIGN «Модуль 2»). The
// temporary customer pilot (a child of vellum) has the Postgres db labelled
// platform.cozystack.io/no-delete=true, a child tenant dev (namespace
// tenant-vellum-pilot-dev) with the machine legacy, and backups of both. As
// the super-admin of vellum the learner stops the customer's machine, takes
// the last backup of db, finds where each backup's data lives and what of it
// outlives the tenant, gets the guardrail's refusal and removes the label right
// before the deletion (the order of lesson offboarding; persona p34 Горан,
// 31.12.2026: the lab removed the label before the decision on the backups),
// then deletes pilot and checks that the tenants are gone.
// - The refusal: ValidatingAdmissionPolicy cozystack-no-delete-guardrail,
//   «Deletion blocked: object carries platform.cozystack.io/no-delete=true. To
//   bypass, first remove the label: …» (golden stand-c2-2026-12-24/10; code
//   packages/core/platform/templates/deletion-protection.yaml:28–62).
// - Deleting the Tenant removes the subtree, the volumes and the Backup
//   objects (golden 12). The finalizer backups.cozystack.io/cleanup of a
//   Backup asks Velero to delete the machine's backup with its data
//   (internal/backupcontroller/backup_controller.go:211–252, DeleteBackupRequest),
//   while for Postgres it deletes only the postgresql.cnpg.io Backup and leaves
//   the Barman archive in the platform bucket (backup_controller.go:254–262):
//   s3://<bucket of BucketClaim bucket-cozy-backups>/<namespace>/<app>/ (backupstrategy-controller
//   templates/strategy-cnpg-default.yaml:18–20). Golden 12 did not inspect the
//   bucket; the emulator keeps the archive as the code does (state/backups.ts).
// - The VM backup through cozy-default (golden 03: VMInstance → Velero/cozy-default-velero-vminstance).
// Wrong paths: deleting the namespace by hand (the tenant is deleted as an
// application, its namespace goes with it); deleting the tenant before the
// last backup succeeded (the goal shows no backup left).

import { bi, t } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import { kubectlCalls } from '../../labs/cmd';
import { ROOT_SEAWEEDFS, SYSTEM_BUCKET } from '../../c1/labs/backup-orders';
import { field, filled } from './field';
import { TENANT_VELLUM, VELLUM, appIn, createMissing, getJson, untilAppReady } from './vellum';

const ID = 'c2.offboard';
export const PILOT = 'tenant-vellum-pilot';
export const PILOT_DEV = 'tenant-vellum-pilot-dev';

const TENANT_PILOT = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: pilot
  namespace: ${VELLUM}
spec:
  resourceQuotas:
    cpu: "4"
    memory: 8Gi
    storage: 40Gi
`;
const TENANT_PILOT_DEV = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: dev
  namespace: ${PILOT}
spec:
  resourceQuotas:
    cpu: "2"
    memory: 4Gi
    storage: 20Gi
`;
const POSTGRES_DB = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: db
  namespace: ${PILOT}
  labels:
    platform.cozystack.io/no-delete: "true"
spec:
  replicas: 1
  size: 1Gi
  resourcesPreset: t1.micro
`;
/** The machine legacy of pilot-dev: CirrOS 0.6.3, u1.nano (golden 03, VMInstance legacy). */
const VMDISK_LEGACY = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: legacy
  namespace: ${PILOT_DEV}
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: 1Gi
  storageClass: replicated
`;
const VM_LEGACY = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: legacy
  namespace: ${PILOT_DEV}
spec:
  instanceType: u1.nano
  instanceProfile: cirros
  runStrategy: Always
  disks:
    - name: legacy
`;
const backupJob = (name: string, ns: string, kind: string, app: string) => `apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: ${kind}
    name: ${app}
  backupClassName: cozy-default
`;

/** The learner's own backup of db (not the one the lab started with) that succeeded. */
const lastBackup = (c: CozyFacts) => (c.backupJobs ?? []).find((j) => j.namespace === PILOT && j.kind === 'Postgres' && j.app === 'db' && j.name !== 'db-1' && j.phase === 'Succeeded');
const refused = (c: CozyFacts) => c.typed.some((x) => /Deletion blocked: object carries platform\.cozystack\.io\/no-delete=true/.test(x.out));
const unlabelled = (c: CozyFacts) => { const a = appIn(c, 'Postgres', 'db', PILOT); return !a || a.labels?.['platform.cozystack.io/no-delete'] !== 'true'; };
/** The machine of pilot's dev is stopped (runStrategy Halted), or already gone with the tenant. */
const stopped = (c: CozyFacts) => appIn(c, 'VMInstance', 'legacy', PILOT_DEV)?.spec.runStrategy === 'Halted';
const pilotGone = (c: CozyFacts) => !c.tenants.some((x) => x.namespace.startsWith(PILOT) && x.nsExists !== false) && !appIn(c, 'Tenant', 'pilot', VELLUM) && !c.pvcs.some((p) => p.ns.startsWith(PILOT));
/** A line that removed the label from db while the label was still there (before any refusal, the order of the step is lost). */
const unlabelledBeforeRefusal = (c: CozyFacts) => {
  const first = c.typed.find((x) => /Deletion blocked: object carries platform\.cozystack\.io\/no-delete=true/.test(x.out));
  return c.typed.some((x) => x.exit === 0 && (!first || x.at < first.at) && kubectlCalls(x.line).some((k) => k.verb === 'label' && k.args.some((a) => a === 'platform.cozystack.io/no-delete-')));
};
const deletedNamespace = (c: CozyFacts) => c.typed.some((x) => kubectlCalls(x.line).some((k) => k.verb === 'delete' && /^(ns|namespaces?)$/.test(k.args[0] ?? '') && k.args.some((a) => a.startsWith(PILOT))));

const WHERE = field('c2-offboard-where', bi('Где останется архив базы `db` после удаления тенанта?', 'Where does the archive of the database `db` stay after the tenant is deleted?'), {
  placeholder: 's3://…',
  accept: (v) => /tenant-vellum-pilot\/db\b/.test(v),
  right: bi('Стратегия CloudNativePG пишет базовые копии и журналы WAL в системный бакет платформы, заказанный заявкой BucketClaim `bucket-cozy-backups`, под префиксом `tenant-vellum-pilot/db/`; настоящее имя бакета стоит в пути первым. При удалении объекта Backup она удаляет только объект Backup оператора CloudNativePG, а архив оставляет, поэтому он переживёт тенант. Платформенная команда записывает этот префикс, чтобы через год удалить архив через хранилище объектов.', 'The CloudNativePG strategy writes the base backups and the WAL files to the platform’s system bucket, ordered by the BucketClaim `bucket-cozy-backups`, under the prefix `tenant-vellum-pilot/db/`; the bucket’s real name comes first in the path. When a Backup object is deleted, the strategy deletes only the CloudNativePG operator’s Backup object and leaves the archive, so the archive outlives the tenant. The platform team records this prefix to delete the archive through the object store a year later.'),
  wrong: bi('Прочтите `spec.driverMetadata` объекта Backup последней копии базы, где названо, куда стратегия пишет архив.', 'Read `spec.driverMetadata` of the Backup object of the database’s last backup: it names where the strategy writes the archive.'),
});

/**
 * The parts of a right answer about the machine's backup. Persona p32 Нино (31.12.2026): answers that named the
 * namespace by its name, or said that the Backup's finalizer has Velero delete the copy with the tenant, were refused
 * for want of the words «в пространстве имён». The answer is right when it names the backup (or Velero), says it is
 * deleted, and gives the reason: where the Backup object lives (its namespace or the tenant) or what deletes the copy
 * (the finalizer, a DeleteBackupRequest, Velero).
 */
const WHY_PARTS = {
  backup: /(backup|cop(y|ies)|копи|velero)/i,
  deleted: /(удал|delet|уход|уйд|исчез|gone|goes|go away|removed|disappear|vanish|destroy)/i,
  where: /(пространств\S* имён|namespace|pilot-dev|(лежит|хранится|находится)\s+(\S+\s+)?в\s+(\S+\s+)?тенант|(lives|sits|is kept)\s+in\s+(the\s+)?(\S+\s+)?tenant)/i,
  how: /(финализатор|finali[sz]er|DeleteBackupRequest|velero)/i,
  kept: /(не\s+удал|не\s+исчез|останется\s+в|пережив|not\s+(be\s+)?delet|survive|stays|is kept|remains)/i,
};
const whyMissing = (v: string) => ({
  backup: !WHY_PARTS.backup.test(v),
  deleted: !WHY_PARTS.deleted.test(v) || WHY_PARTS.kept.test(v),
  reason: !(WHY_PARTS.where.test(v) || WHY_PARTS.how.test(v)),
});

const WHY = field('c2-offboard-why', bi('Почему копии машины `legacy` после удаления тенанта не останется?', 'Why is no backup of the machine `legacy` left after the tenant is deleted?'), {
  placeholder: bi('объект Backup лежит в…', 'the Backup object lives in…'),
  // ПРА-5/6 and ENG-4/1 (r09a): the content counts, not the wording; the English forms the course teaches count as the Russian ones do.
  accept: (v) => { const m = whyMissing(v); return !m.backup && !m.deleted && !m.reason; },
  right: bi('Объект Backup `legacy-1` лежит в пространстве имён `tenant-vellum-pilot-dev` и удаляется вместе с ним, а его финализатор создаёт запрос DeleteBackupRequest, по которому Velero удаляет копию машины вместе с данными в хранилище.', 'The Backup object `legacy-1` lives in the namespace `tenant-vellum-pilot-dev` and is deleted with it, and its finalizer creates a DeleteBackupRequest, by which Velero deletes the machine’s backup together with its data in the storage.'),
  // The answer is told what it lacks.
  wrong: (v) => {
    const m = whyMissing(v);
    if (m.backup) return bi('Ответ должен говорить о копии машины: об объекте Backup `legacy-1` или о копии в Velero.', 'The answer should be about the machine’s backup: the Backup object `legacy-1` or the backup in Velero.');
    if (m.deleted) return bi('Скажите, что станет с объектом Backup и копией, когда тенант удалят.', 'Say what happens to the Backup object and the backup when the tenant is deleted.');
    return bi('Объясните, почему копия удалится: где лежит объект Backup машины или что удаляет копию в Velero.', 'Explain why the backup is deleted: where the machine’s Backup object lives, or what deletes the backup in Velero.');
  },
});

/**
 * Persona p34 Горан (31.12.2026): after the tenant was deleted the goals of the earlier steps stayed unticked and the lab
 * said nothing. A goal that can no longer be reached because the tenant is gone says so, and what the step was for.
 */
const goneBefore = (f: CozyStepFacts, what: { ru: string; en: string }) => (pilotGone(f.c)
  ? bi(`Тенант \`pilot\` уже удалён, и ${what.ru} теперь нельзя: удаление необратимо. В настоящем отключении это значит, что ${what.ru} не успели. Чтобы пройти порядок до конца, нажмите «Начать с чистой платформы».`, `The tenant \`pilot\` is already deleted, so ${what.en} is no longer possible: the deletion cannot be undone. In a real offboarding this means that ${what.en} came too late. To walk the whole order, press “Start from a clean platform”.`)
  : undefined);

const wrongPath = (f: CozyStepFacts) => {
  if (deletedNamespace(f.c)) return bi('Пространство имён тенанта вручную не удаляют: тенант удаляют как приложение, объект Tenant `pilot` в пространстве имён `tenant-vellum`, и его пространство имён уходит вместе с ним, а заодно дочерний тенант, тома и группы Keycloak.', 'A tenant’s namespace is not deleted by hand: the tenant is deleted as an application, by deleting the Tenant object `pilot` in the namespace `tenant-vellum`, and its namespace goes with it, together with the child tenant, the volumes and the Keycloak groups.');
  return undefined;
};

export const offboard: CozyLab = {
  id: ID,
  title: bi('Отключить клиента', 'Offboard a customer'),
  intro: bi(
    'Договор с временным клиентом `pilot` закончился. От имени суперадминистратора `vellum` вы останавливаете его машину, делаете последнюю копию базы, снимаете защиту от удаления, выясняете, какие копии переживут тенант, и удаляете тенант вместе с дочерним.',
    'The contract with the temporary customer `pilot` has ended. As the `vellum` super-admin you stop its machine, take the last backup of the database, remove the deletion protection, find out which backups outlive the tenant and delete the tenant with its child tenant.',
  ),
  identity: 'vellum-super-admin',
  panel: 'terminal',
  preparePatches: ROOT_SEAWEEDFS,
  prepare: [...SYSTEM_BUCKET, TENANT_VELLUM, TENANT_PILOT, TENANT_PILOT_DEV, POSTGRES_DB, VMDISK_LEGACY, VM_LEGACY],
  async setup(s) {
    if (s.reached.includes('deleted')) return;
    // The backups the customer already had: db-1 of the database and legacy-1 of the machine.
    await untilAppReady(s, 'postgreses', 'db', PILOT, 600_000);
    await untilAppReady(s, 'vminstances', 'legacy', PILOT_DEV, 600_000);
    await createMissing(s, backupJob('db-1', PILOT, 'Postgres', 'db'));
    await createMissing(s, backupJob('legacy-1', PILOT_DEV, 'VMInstance', 'legacy'));
    for (const [ns, name] of [[PILOT, 'db-1'], [PILOT_DEV, 'legacy-1']]) {
      await s.until(t(bi(`копия ${name}`, `backup ${name}`)), async () => (await getJson(s, 'backupjobs.backups.cozystack.io', '-n', ns, name))?.status?.phase === 'Succeeded', 900_000);
    }
    s.say(t(bi('у клиента pilot есть база, машина и их копии', 'the customer pilot has a database, a machine and their backups')));
  },
  files: { 'db-last.yaml': backupJob('db-last', PILOT, 'Postgres', 'db') },
  sample: {
    // golden stand-c2-2026-12-24/10 refused `blank` in tenant-root; the names are this lab's (p34 Горан), the message is the policy's own.
    command: 'kubectl delete postgres -n tenant-vellum-pilot db',
    output: "The postgreses \"db\" is invalid: : ValidatingAdmissionPolicy 'cozystack-no-delete-guardrail' with binding 'cozystack-no-delete-guardrail' denied request: Deletion blocked: object carries platform.cozystack.io/no-delete=true. To bypass, first remove the label: kubectl label <kind> <name> --namespace <ns> platform.cozystack.io/no-delete- (omit --namespace for cluster-scoped resources)",
  },
  parts: [
    {
      id: 'stop',
      title: bi('Доступ и приложения клиента', 'Access and the customer’s applications'),
      minutes: '0–4',
      body: [
        bi(
          'Отключение начинают с того, что клиент больше не может менять свои данные. Людей клиента убирают из групп его тенантов в Keycloak (как это делают, покажет модуль 4), а приложения останавливают, чтобы последние копии сделали с данных, которые уже не меняются. У клиента `pilot` не было своих пользователей платформы, поэтому здесь осталось остановить машину `legacy` в дочернем тенанте `dev` (пространство имён `tenant-vellum-pilot-dev`). Машину останавливают полем `runStrategy: Halted` её заказа VMInstance: `kubectl patch vminstances.apps.cozystack.io -n tenant-vellum-pilot-dev legacy --type=merge -p \'{"spec":{"runStrategy":"Halted"}}\'`.',
          'Offboarding starts by making sure the customer can no longer change its data. The customer’s people are removed from the groups of its tenants in Keycloak (module 4 shows how), and the applications are stopped, so that the last backups are taken of data that no longer changes. The customer `pilot` had no platform users of its own, so what is left here is to stop the machine `legacy` in the child tenant `dev` (namespace `tenant-vellum-pilot-dev`). A machine is stopped with the field `runStrategy: Halted` of its VMInstance order: `kubectl patch vminstances.apps.cozystack.io -n tenant-vellum-pilot-dev legacy --type=merge -p \'{"spec":{"runStrategy":"Halted"}}\'`.',
        ),
      ],
      goals: [
        {
          id: 'stopped',
          text: bi('Машина `legacy` клиента остановлена', 'The customer’s machine `legacy` is stopped'),
          hint: bi('Наберите `kubectl patch vminstances.apps.cozystack.io -n tenant-vellum-pilot-dev legacy --type=merge -p \'{"spec":{"runStrategy":"Halted"}}\'`.', 'Type `kubectl patch vminstances.apps.cozystack.io -n tenant-vellum-pilot-dev legacy --type=merge -p \'{"spec":{"runStrategy":"Halted"}}\'`.'),
          why: (f) => goneBefore(f, { ru: 'остановить машину до последних копий', en: 'stopping the machine before the last backups' }) ?? wrongPath(f),
          check: (f) => stopped(f.c),
        },
      ],
    },
    {
      id: 'backup',
      title: bi('Последняя копия', 'The last backup'),
      minutes: '4–10',
      body: [
        bi(
          'Вы работаете суперадминистратором `vellum`, а `pilot` — его дочерний тенант, поэтому права на него у вас есть. Посмотрите, что у клиента осталось: `kubectl get postgres,backupjobs,backups -n tenant-vellum-pilot` и то же для `tenant-vellum-pilot-dev`. Затем закажите последнюю копию базы по заготовке из файла `db-last.yaml`. Примените её и проверьте, что BackupJob перешёл в `Succeeded`: база здесь маленькая, и копия проходит за секунды, а у настоящего клиента её ждут дольше.',
          'You work as the `vellum` super-admin, and `pilot` is its child tenant, so you have access to it. See what the customer has left: `kubectl get postgres,backupjobs,backups -n tenant-vellum-pilot` and the same for `tenant-vellum-pilot-dev`. Then order the last backup of the database: the draft is in `db-last.yaml`. Apply it and check that the BackupJob reached `Succeeded`: the database here is small and the backup takes seconds, while for a real customer you wait longer.',
        ),
      ],
      goals: [
        {
          id: 'last-backup',
          text: bi('Последняя копия базы `db` готова', 'The last backup of the database `db` has succeeded'),
          hint: bi('Наберите `kubectl apply -f db-last.yaml`, затем `kubectl get backupjobs -n tenant-vellum-pilot`.', 'Type `kubectl apply -f db-last.yaml`, then `kubectl get backupjobs -n tenant-vellum-pilot`.'),
          why: (f) => goneBefore(f, { ru: 'сделать последнюю копию базы', en: 'taking the last backup of the database' }) ?? wrongPath(f),
          check: (f) => !!lastBackup(f.c),
        },
      ],
    },
    {
      id: 'save',
      title: bi('Что переживёт тенант', 'What outlives the tenant'),
      minutes: '15–21',
      body: [
        bi(
          'По договору копию базы нужно хранить ещё год, а машину клиент забирать не стал. Копии лежат в разных местах, и удаление тенанта действует на них по-разному. Прочтите объекты Backup обоих тенантов: `kubectl get backups.backups.cozystack.io -n tenant-vellum-pilot -o yaml` и то же для `tenant-vellum-pilot-dev`. В `spec.driverMetadata` каждого названо, где стратегия хранит данные копии. Ответьте в полях, где останется архив базы и почему не останется копии машины. Объект Backup можно сохранить в файл, но файл будет лишь записью о копии: саму копию машины Velero удалит вместе с тенантом, и восстановить из такого файла будет нечего.',
          'Under the contract a copy of the database has to be kept for another year, and the customer chose not to keep the machine. The backups live in different places, and deleting the tenant affects them differently. Read the Backup objects of both tenants: `kubectl get backups.backups.cozystack.io -n tenant-vellum-pilot -o yaml` and the same for `tenant-vellum-pilot-dev`. The `spec.driverMetadata` of each names where the strategy keeps the backup’s data. Answer in the fields where the archive of the database stays and why no backup of the machine is left. You may save a Backup object to a file, but the file is only a record of the backup: Velero deletes the machine’s backup itself together with the tenant, and nothing can be restored from that file.',
        ),
        WHERE,
        WHY,
      ],
      goals: [
        {
          id: 'saved',
          text: bi('Найдено, где лежит архив базы, и названо, почему копии машины не останется', 'You found where the database’s archive lives and explained why no backup of the machine is left'),
          hint: bi('Выведите объект Backup базы `db` в виде YAML и найдите в `spec.driverMetadata` ключ `cnpg.io/destination-path`. Для машины прочтите объект Backup в `tenant-vellum-pilot-dev`: в каком пространстве имён он лежит и что делает его финализатор.', 'Print the Backup object of the database `db` as YAML and find the key `cnpg.io/destination-path` in its `spec.driverMetadata`. For the machine, read the Backup object in `tenant-vellum-pilot-dev`: which namespace it lives in and what its finalizer does.'),
          // p34 Горан: the right answers are the step's result; the goal no longer waits for the YAML the answers were read from.
          check: () => filled('c2-offboard-where') && filled('c2-offboard-why'),
        },
      ],
    },
    {
      id: 'label',
      title: bi('Защита от удаления', 'The deletion protection'),
      minutes: '10–15',
      body: [
        bi(
          'Префикс архива записан, и защита по договору больше не нужна, поэтому метку снимают сейчас, последней перед удалением тенанта. Сначала попробуйте удалить базу командой `kubectl delete postgres -n tenant-vellum-pilot db` и прочтите отказ, в котором названы политика, отклонившая запрос, и команда, снимающая метку. Затем снимите метку с базы. Саму базу удалять не нужно, потому что она уйдёт вместе с тенантом.',
          'The archive’s prefix is recorded and the protection under the contract is no longer needed, so the label is removed now, last before the tenant is deleted. First try to delete the database: `kubectl delete postgres -n tenant-vellum-pilot db`, and read the refusal: it names the policy that gave it and the command that removes the label. Then remove the label from the database. You need not delete the database itself, because it goes with the tenant.',
        ),
      ],
      goals: [
        {
          id: 'unlabelled',
          text: bi('Отказ политики получен, и метка no-delete с базы снята', 'The policy’s refusal came, and the no-delete label is removed from the database'),
          hint: bi('Сначала наберите `kubectl delete postgres -n tenant-vellum-pilot db` и прочтите отказ, затем `kubectl label postgres -n tenant-vellum-pilot db platform.cozystack.io/no-delete-`.', 'First type `kubectl delete postgres -n tenant-vellum-pilot db` and read the refusal, then `kubectl label postgres -n tenant-vellum-pilot db platform.cozystack.io/no-delete-`.'),
          // p34 Горан: with the label removed before any refusal the goal was out of reach, and the hint repeated the command already typed.
          why: (f) => {
            if (!refused(f.c) && pilotGone(f.c)) return goneBefore(f, { ru: 'увидеть отказ политики защиты', en: 'seeing the protection policy’s refusal' });
            if (!refused(f.c) && unlabelled(f.c) && unlabelledBeforeRefusal(f.c)) return bi('Метка снята, но отказа политики вы не видели, а шаг учит его читать: по отказу видно, что защита действует и какой командой её снимают. Верните метку командой `kubectl label postgres -n tenant-vellum-pilot db platform.cozystack.io/no-delete=true`, попробуйте удалить базу и снимите метку снова.', 'The label is removed, but you have not seen the policy’s refusal, and the step teaches to read it: the refusal shows that the protection works and which command removes it. Put the label back with `kubectl label postgres -n tenant-vellum-pilot db platform.cozystack.io/no-delete=true`, try to delete the database and remove the label again.');
            return wrongPath(f);
          },
          check: (f) => refused(f.c) && unlabelled(f.c),
        },
      ],
    },
    {
      id: 'delete',
      title: bi('Удаление тенанта', 'Deleting the tenant'),
      minutes: '21–27',
      body: [
        bi(
          'Удаление тенанта необратимо, поэтому сначала убедитесь, что цели всех прежних шагов отмечены. Затем удалите тенант `pilot`: `kubectl delete tenants -n tenant-vellum pilot`. Удаление занимает около двух минут, потому что первым уходит дочерний тенант `dev`, затем приложения и тома. Все пространства имён видит только роль администратора кластера, а вы проверьте, что `pilot` пропал из `kubectl get tenants -n tenant-vellum` и что квоты клиента вернулись в пул `vellum`: `kubectl get resourcequota -n tenant-vellum`.',
          'Deleting a tenant cannot be undone, so first make sure that the goals of all earlier steps are ticked. Then delete the tenant `pilot`: `kubectl delete tenants -n tenant-vellum pilot`. The deletion takes about two minutes, because the child tenant `dev` goes first, then the applications and the volumes. Only the cluster administrator role sees all namespaces; you check that `pilot` is gone from `kubectl get tenants -n tenant-vellum` and that the customer’s quotas returned to the pool of `vellum`: `kubectl get resourcequota -n tenant-vellum`.',
        ),
      ],
      goals: [
        {
          id: 'deleted',
          text: bi('Тенант `pilot` удалён вместе с дочерним тенантом `dev`; пространств имён и томов клиента не осталось', 'The tenant `pilot` is deleted with its child tenant `dev`, and no namespaces and volumes of the customer are left'),
          hint: bi('Удалите объект Tenant `pilot` в пространстве имён `tenant-vellum` и подождите пару минут.', 'Delete the Tenant object `pilot` in the namespace `tenant-vellum` and wait a couple of minutes.'),
          why: (f) => {
            if (pilotGone(f.c) && !f.done.has('last-backup')) return bi('Тенант удалён раньше, чем последняя копия базы стала готова: последней копии с данными, которые уже не менялись, у клиента теперь нет.', 'The tenant was deleted before the last backup of the database had succeeded: the customer now has no last backup of data that no longer changed.');
            if (pilotGone(f.c) && !f.done.has('stopped')) return bi('Тенант удалён, а машину перед последними копиями так и не остановили. Цель этого шага отметится, когда будут отмечены цели прежних шагов.', 'The tenant is deleted, but the machine was never stopped before the last backups. The goal of this step ticks once the goals of the earlier steps are ticked.');
            if (pilotGone(f.c) && !f.done.has('saved')) return bi('Тенант удалён. Ответьте в полях шага «Что переживёт тенант», где остался архив базы и почему не осталось копии машины, и цель отметится.', 'The tenant is deleted. Answer in the fields of the step “What outlives the tenant” where the database’s archive stayed and why no backup of the machine is left, and the goal ticks.');
            return wrongPath(f);
          },
          check: (f) => pilotGone(f.c) && f.done.has('stopped') && f.done.has('last-backup') && f.done.has('saved'),
        },
      ],
    },
  ],
};
