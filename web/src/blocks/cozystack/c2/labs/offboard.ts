// Lab c2.offboard «Отключить клиента» (module 2, lesson
// cozystack-platform-operator.lab-offboard; C2-DESIGN «Модуль 2»). The
// temporary customer pilot (a child of vellum) has the Postgres db labelled
// platform.cozystack.io/no-delete=true, a child tenant pilot-dev with the
// machine legacy, and backups of both. As the super-admin of vellum the
// learner takes the last backup of db, gets the guardrail's refusal and
// removes the label, saves the machine's Backup object to a file and names
// why, then deletes pilot and checks that no tenant-vellum-pilot* namespaces
// and volumes are left.
// - The refusal: ValidatingAdmissionPolicy cozystack-no-delete-guardrail,
//   «Deletion blocked: object carries platform.cozystack.io/no-delete=true. To
//   bypass, first remove the label: …» (golden stand-c2-2026-12-24/10; code
//   packages/core/platform/templates/deletion-protection.yaml:28–62).
// - Deleting the Tenant removes the subtree, the volumes, the Backup objects
//   and with them the Velero backup of the machine (golden 12;
//   backup_controller.go finalizer backups.cozystack.io/cleanup).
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
/** A home file holding the machine's Backup object. */
const savedBackup = (c: CozyFacts) => c.typed.some((x) => x.wrote && /kind: Backup\b|"kind": "Backup"/.test(x.wrote.content) && /velero:\/\/|velero\.io\/backup-name/.test(x.wrote.content) && /legacy/.test(x.wrote.content));
const pilotGone = (c: CozyFacts) => !c.tenants.some((x) => x.namespace.startsWith(PILOT) && x.nsExists !== false) && !appIn(c, 'Tenant', 'pilot', VELLUM) && !c.pvcs.some((p) => p.ns.startsWith(PILOT));
const deletedNamespace = (c: CozyFacts) => c.typed.some((x) => kubectlCalls(x.line).some((k) => k.verb === 'delete' && /^(ns|namespaces?)$/.test(k.args[0] ?? '') && k.args.some((a) => a.startsWith(PILOT))));

const WHY = field('c2-offboard-why', bi('Почему после удаления тенанта копий не останется?', 'Why will no backups be left after the tenant is deleted?'), {
  placeholder: bi('объекты Backup живут в…', 'Backup objects live in…').ru,
  accept: (v) => /(пространств|namespace|тенант|tenant)/i.test(v) && /(удал|delet|уход|уйд|исчез|gone|go\b|goes|removed)/i.test(v),
  right: bi('Объекты Backup лежат в пространстве имён тенанта и удаляются вместе с ним, а финализатор объекта Backup удаляет и саму копию машины в Velero. Платформа не хранит копий клиента после его отключения.', 'The Backup objects live in the tenant’s namespace and are deleted with it, and the Backup object’s finalizer deletes the machine’s copy in Velero too. The platform keeps no backups of a customer after offboarding.'),
  wrong: bi('Подумайте, в каком пространстве имён лежат объекты Backup и что с ними станет, когда пространство имён тенанта удалят.', 'Think about the namespace the Backup objects live in and what happens to them when the tenant’s namespace is deleted.'),
});

const wrongPath = (f: CozyStepFacts) => {
  if (deletedNamespace(f.c)) return bi('Пространство имён тенанта руками не удаляют: тенант удаляют как приложение, объект Tenant `pilot` в пространстве имён `tenant-vellum`, и его пространство имён уходит вместе с ним, а заодно дочерний тенант, тома и группы Keycloak.', 'A tenant’s namespace is not deleted by hand: the tenant is deleted as an application, the Tenant object `pilot` in the namespace `tenant-vellum`, and its namespace goes with it, together with the child tenant, the volumes and the Keycloak groups.');
  return undefined;
};

export const offboard: CozyLab = {
  id: ID,
  title: bi('Отключить клиента', 'Offboard a customer'),
  intro: bi(
    'Договор с временным клиентом `pilot` закончился. От имени суперадминистратора `vellum` вы снимаете последнюю копию его базы, снимаете защиту от удаления, сохраняете описание копии машины и удаляете тенант вместе с дочерним.',
    'The contract with the temporary customer `pilot` has ended. As the super-admin of `vellum` you take the last backup of its database, remove the deletion protection, save the description of the machine’s backup and delete the tenant with its child.',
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
    command: 'kubectl delete postgres -n tenant-root blank',
    output: "The postgreses \"blank\" is invalid: : ValidatingAdmissionPolicy 'cozystack-no-delete-guardrail' with binding 'cozystack-no-delete-guardrail' denied request: Deletion blocked: object carries platform.cozystack.io/no-delete=true. To bypass, first remove the label: kubectl label <kind> <name> --namespace <ns> platform.cozystack.io/no-delete- (omit --namespace for cluster-scoped resources)",
  },
  parts: [
    {
      id: 'backup',
      title: bi('Последняя копия', 'The last backup'),
      minutes: '0–8',
      body: [
        bi(
          'Вы работаете суперадминистратором `vellum`, а `pilot` — его дочерний тенант, поэтому права на него у вас есть. Посмотрите, что у клиента осталось: `kubectl get postgres,backupjobs,backups -n tenant-vellum-pilot` и то же для `tenant-vellum-pilot-dev`. Затем закажите последнюю копию базы по заготовке из файла `db-last.yaml`. Примените её и дождитесь, пока BackupJob перейдёт в `Succeeded`.',
          'You work as the super-admin of `vellum`, and `pilot` is its child tenant, so you have rights on it. See what the customer has left: `kubectl get postgres,backupjobs,backups -n tenant-vellum-pilot` and the same for `tenant-vellum-pilot-dev`. Then order the last backup of the database: the draft is in `db-last.yaml`. Apply it and wait until the BackupJob reaches `Succeeded`.',
        ),
      ],
      goals: [
        {
          id: 'last-backup',
          text: bi('Последняя копия базы db прошла', 'The last backup of the database `db` has succeeded'),
          hint: bi('Наберите `kubectl apply -f db-last.yaml`, затем `kubectl get backupjobs -n tenant-vellum-pilot`.', 'Type `kubectl apply -f db-last.yaml`, then `kubectl get backupjobs -n tenant-vellum-pilot`.'),
          why: wrongPath,
          check: (f) => !!lastBackup(f.c),
        },
      ],
    },
    {
      id: 'label',
      title: bi('Защита от удаления', 'The deletion protection'),
      minutes: '8–14',
      body: [
        bi(
          'Попробуйте удалить базу командой `kubectl delete postgres -n tenant-vellum-pilot db`. Прочтите отказ, в котором названы политика, отклонившая запрос, и команда, снимающая метку. Снимите метку с базы. Саму базу удалять не обязательно: она уйдёт вместе с тенантом, но с меткой тенант не удалился бы до конца.',
          'Try to delete the database: `kubectl delete postgres -n tenant-vellum-pilot db`. Read the refusal: it names the policy that gave it and the command that removes the label. Remove the label from the database. You need not delete the database itself: it goes with the tenant, but with the label the tenant would not be deleted completely.',
        ),
      ],
      goals: [
        {
          id: 'unlabelled',
          text: bi('Отказ политики получен, и метка no-delete с базы снята', 'The policy’s refusal came, and the no-delete label is removed from the database'),
          hint: bi('Наберите `kubectl label postgres -n tenant-vellum-pilot db platform.cozystack.io/no-delete-`.', 'Type `kubectl label postgres -n tenant-vellum-pilot db platform.cozystack.io/no-delete-`.'),
          why: wrongPath,
          check: (f) => refused(f.c) && unlabelled(f.c),
        },
      ],
    },
    {
      id: 'save',
      title: bi('Описание копии машины', 'The machine backup’s description'),
      minutes: '14–19',
      body: [
        bi(
          'Копию машины `legacy` сняла стратегия Velero, а объект Backup `legacy-1` в `tenant-vellum-pilot-dev` говорит, где она лежит. Сохраните его в файл: `kubectl get backups -n tenant-vellum-pilot-dev legacy-1 -o yaml > legacy-1.yaml`. Затем впишите в поле, почему после удаления тенанта такой копии в платформе не останется.',
          'The backup of the machine `legacy` was taken by the Velero strategy, and the Backup object `legacy-1` in `tenant-vellum-pilot-dev` says where it is. Save it to a file: `kubectl get backups -n tenant-vellum-pilot-dev legacy-1 -o yaml > legacy-1.yaml`. Then type into the field why no such backup will be left in the platform after the tenant is deleted.',
        ),
        WHY,
      ],
      goals: [
        {
          id: 'saved',
          text: bi('Объект Backup машины сохранён в файл, и названо, почему копий не останется', 'The machine’s Backup object is saved to a file, and you named why no backups will be left'),
          hint: bi('Сохраните вывод `kubectl get backups -n tenant-vellum-pilot-dev legacy-1 -o yaml` в файл через `>`.', 'Save the output of `kubectl get backups -n tenant-vellum-pilot-dev legacy-1 -o yaml` to a file with `>`.'),
          check: (f) => savedBackup(f.c) && filled('c2-offboard-why'),
        },
      ],
    },
    {
      id: 'delete',
      title: bi('Удаление тенанта', 'Deleting the tenant'),
      minutes: '19–25',
      body: [
        bi(
          'Удалите тенант `pilot`: `kubectl delete tenants -n tenant-vellum pilot`. Удаление занимает около двух минут, потому что первым уходит `pilot-dev`, затем приложения и тома. Пространства имён целиком видит только администратор платформы, а вы проверьте, что `pilot` пропал из `kubectl get tenants -n tenant-vellum` и что квоты клиента вернулись в пул `vellum`: `kubectl get resourcequota -n tenant-vellum`.',
          'Delete the tenant `pilot`: `kubectl delete tenants -n tenant-vellum pilot`. The deletion takes about two minutes, because `pilot-dev` goes first, then the applications and the volumes. Only the platform administrator sees all namespaces; you check that `pilot` is gone from `kubectl get tenants -n tenant-vellum` and that the customer’s quotas returned to the pool of `vellum`: `kubectl get resourcequota -n tenant-vellum`.',
        ),
      ],
      goals: [
        {
          id: 'deleted',
          text: bi('Тенант pilot удалён вместе с pilot-dev, пространств имён и томов клиента нет', 'The tenant `pilot` is deleted with `pilot-dev`, and no namespaces and volumes of the customer are left'),
          hint: bi('Удалите объект Tenant `pilot` в пространстве имён `tenant-vellum` и подождите пару минут.', 'Delete the Tenant object `pilot` in the namespace `tenant-vellum` and wait a couple of minutes.'),
          why: (f) => (pilotGone(f.c) && !f.done.has('last-backup') ? bi('Тенант удалён раньше, чем прошла последняя копия базы: вместе с тенантом ушли и копии, и последнюю копию клиенту теперь не отдать.', 'The tenant was deleted before the last backup of the database had succeeded: the backups went with the tenant, and the last backup cannot be handed to the customer now.') : wrongPath(f)),
          check: (f) => pilotGone(f.c) && f.done.has('last-backup') && f.done.has('saved'),
        },
      ],
    },
  ],
};
