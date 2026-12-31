// Lab c2.restore-deleted «Вернуть удалённое» (module 6, lesson
// cozystack-platform-operator.lab-restore-deleted; C2-DESIGN «Модуль 6»).
// Nordline has a backup of the database shop with three rows in orders and a
// backup of the machine legacy; the customer deleted shop. As Nordline's
// super-admin the learner restores shop (the first RestoreJob into a missing
// app fails, and the learner names why; an empty shop with the same values is
// ordered and restored, and the three rows are back), restores legacy into
// tenant-vellum-nordline-dev next to the original, and sees the restore into
// tenant-vellum-orders refused at the tenant boundary.
// Golden stand-c2-2026-12-24/03:
// - «target Postgres application not found: tenant-c2rec-acme/shop (deploy it
//   before requesting a copy restore)», reason RestoreFailed;
// - the VM restored with options.targetNamespace into the child tenant runs
//   next to the original;
// - «target namespace "tenant-c2rec-orders" is not within tenant
//   "tenant-c2rec-acme"; a cross-tenant restore is not allowed».
// Wrong paths: shop ordered with another volume size or version (the target
// must match the source order); the machine restored under another name into
// the same namespace (refused by 1.8.0: «restoring to the same namespace with
// a different application name is not supported due to Velero DataUpload
// limitations…», velerostrategy_controller.go).

import { bi, t } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import { ROOT_SEAWEEDFS, SYSTEM_BUCKET } from '../../c1/labs/backup-orders';
import { field, filled } from './field';
import { quotaNumber } from '../../../../engine/cozystack-kw/facts-c2';
import { POSTGRES_SHOP, ROOM_FOR_NORDLINE, SEED_SHOP, VMDISK_LEGACY, VM_LEGACY, backupJob } from './nordline-apps';
import { NORDLINE, NORDLINE_DEV, ORDERS_NS, TREE_FULL, appIn, clearLeftovers, createMissing, getJson, noticeCleared, ready, untilAppReady } from './vellum';

const ID = 'c2.restore-deleted';
const MISSING = /target Postgres application not found: tenant-vellum-nordline\/shop/;
const CROSS = /is not within tenant "tenant-vellum-nordline"; a cross-tenant restore is not allowed/;
const RENAME = /restoring to the same namespace with a different application name is not supported/;

const RESTORE = `apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: shop-back
  namespace: ${NORDLINE}
spec:
  backupRef:
    name: shop-1
`;
const restoreVm = (cmt: string) => `apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: legacy-to-dev
  namespace: ${NORDLINE}
spec:
  backupRef:
    name: legacy-1
  options:
    targetNamespace: ""   # ${cmt}
`;
const RESTORE_VM = bi(restoreVm('впишите пространство имён, куда восстановить машину'), restoreVm('fill in the namespace to restore the machine into'));

const restoresOf = (c: CozyFacts, backup: string) => (c.restoreJobs ?? []).filter((j) => j.namespace === NORDLINE && j.backup === backup);
const failedMissing = (c: CozyFacts) => restoresOf(c, 'shop-1').some((j) => j.phase === 'Failed' && MISSING.test(j.message ?? ''));
const rows = (c: CozyFacts) => { const t0 = c.sql[`${NORDLINE}/postgres-shop`] ?? {}; return Math.max(t0.orders ?? 0, ...Object.entries(t0).filter(([k]) => k.endsWith('.orders')).map(([, n]) => n)); };
const shopRestored = (c: CozyFacts) => ready(appIn(c, 'Postgres', 'shop', NORDLINE)) && restoresOf(c, 'shop-1').some((j) => j.phase === 'Succeeded') && rows(c) === 3;
const vmCopy = (c: CozyFacts) => ready(appIn(c, 'VMInstance', 'legacy', NORDLINE_DEV)) && ready(appIn(c, 'VMInstance', 'legacy', NORDLINE))
  && c.vms.some((v) => v.ns === NORDLINE_DEV && v.name === 'legacy' && v.phase === 'Running') && restoresOf(c, 'legacy-1').some((j) => j.targetNamespace === NORDLINE_DEV && j.phase === 'Succeeded');
const crossRefused = (c: CozyFacts) => restoresOf(c, 'legacy-1').some((j) => j.targetNamespace === ORDERS_NS && j.phase === 'Failed' && CROSS.test(j.message ?? ''));

const REASON = field('c2-restore-reason', bi('Почему первое восстановление завершилось отказом?', 'Why did the first restore fail?'), {
  placeholder: bi('цели…', 'the target…'),
  // The answer has to name the cause, the missing target, not only a word of absence (r05 ПРА-5/6).
  accept: (v, f) => !!f && failedMissing(f.c) && /(цел|приложени|баз|shop|target|application|database|app\b)/i.test(v) && /(нет|не найден|не существ|отсутств|удал|not found|missing|deleted|removed|absent|no longer exist|nonexistent|not there|isn['’]t there|gone|no such|doesn|does not exist)/i.test(v),
  right: bi('RestoreJob для Postgres не создаёт приложение, а восстанавливает копию в уже существующее. Цель `shop` удалена, поэтому стратегия отказала сразу и просит сначала заказать приложение.', 'A RestoreJob for Postgres does not create the application; it restores the backup into one that exists. The target `shop` is deleted, so the strategy refused at once and asks you to order the application first.'),
  wrong: (_v, f) => (f && failedMissing(f.c) ? bi('Прочтите `status.message` RestoreJob, который завершился отказом: он называет, чего не хватило.', 'Read `status.message` of the failed RestoreJob: it names what was missing.') : bi('Сначала примените `restore.yaml` и дождитесь, чем закончится восстановление.', 'Apply `restore.yaml` first and wait for the restore to finish.')),
});

const shopWhy = (f: CozyStepFacts) => {
  const a = appIn(f.c, 'Postgres', 'shop', NORDLINE);
  // cnpgstrategy_controller.go:2021–2047 (v1.8.0) checks only the PostgreSQL major version (MajorVersionMismatch);
  // a target with a larger volume is valid, a smaller one may not hold the data (r03 ЭКС/6, r04 ФАК-1/m6-3).
  if (a && a.spec.version && a.spec.version !== 'v18') return bi(`Копия снята с PostgreSQL 18, а \`shop\` заказан на \`${a.spec.version}\`. Копия Postgres восстанавливается только в базу той же мажорной версии, иначе RestoreJob отказывает с \`MajorVersionMismatch\` и цель не трогает. Пересоздайте \`shop\` с версией по умолчанию \`v18\`.`, `The backup was taken on PostgreSQL 18, while \`shop\` is ordered on \`${a.spec.version}\`. A Postgres backup is restored only into a database of the same major version; otherwise the RestoreJob refuses with \`MajorVersionMismatch\` and leaves the target untouched. Recreate \`shop\` with the default version \`v18\`.`);
  if (a && quotaNumber('storage', String(a.spec.size ?? '1Gi')) < quotaNumber('storage', '1Gi')) return bi(`У \`shop\` том \`${a.spec.size}\`, а у исходной базы был \`1Gi\`. Том цели должен быть не меньше прежнего, чтобы данные копии поместились; больший том подходит.`, `\`shop\` has the volume \`${a.spec.size}\`, while the original database had \`1Gi\`. The target’s volume must be no smaller than before, so that the backup’s data fits; a larger volume will do.`);
  return undefined;
};
const vmWhy = (f: CozyStepFacts) => {
  if (restoresOf(f.c, 'legacy-1').some((j) => RENAME.test(j.message ?? ''))) return bi('Cozystack 1.8.0 не восстанавливает машину под другим именем в то же пространство имён: Velero записывает данные в тома с исходными именами. Копию рядом с оригиналом восстанавливают в другое пространство имён того же тенанта, через `options.targetNamespace`.', 'Cozystack 1.8.0 does not restore a machine under another name into the same namespace: Velero writes the data into volumes with the original names. A copy next to the original is restored into another namespace of the same tenant, through `options.targetNamespace`.');
  return undefined;
};

export const restoreDeleted: CozyLab = {
  id: ID,
  title: bi('Вернуть удалённое', 'Bring back what was deleted'),
  intro: bi(
    'Клиент Nordline удалил базу `shop`. От имени его суперадминистратора вы возвращаете базу из копии, восстанавливаете машину `legacy` в дочерний тенант `dev` и проверяете, что за границу тенанта восстановление не выходит.',
    'The customer Nordline deleted the database `shop`. As its super-admin you bring the database back from the backup, restore the machine `legacy` into the child tenant `dev` and check that a restore does not cross the tenant boundary.',
  ),
  identity: 'nordline-super-admin',
  panel: 'terminal',
  preparePatches: ROOT_SEAWEEDFS,
  // The room for Nordline comes before nordline-dev, which takes its share from Nordline's quota (r05 ПРА-1/1).
  prepare: [...SYSTEM_BUCKET, ...TREE_FULL.slice(0, -1), ROOM_FOR_NORDLINE, ...TREE_FULL.slice(-1), POSTGRES_SHOP, SEED_SHOP, VMDISK_LEGACY, VM_LEGACY],
  async setup(s) {
    if (s.reached.includes('shop-restored')) return;
    // Other labs' applications in Nordline take the room the database, the machine and their copies need (as in the
    // lab of module 6, review round 30.12.2026).
    noticeCleared(s, await clearLeftovers(s, NORDLINE, (kind, o) => (kind === 'Postgres' && o.metadata.name === 'shop') || ((kind === 'VMDisk' || kind === 'VMInstance') && o.metadata.name === 'legacy')));
    await untilAppReady(s, 'vminstances', 'legacy', NORDLINE, 600_000);
    // The backups the customer had (golden 03: shop-1 and legacy-1 on cozy-default), then the deletion.
    if (!(await getJson(s, 'backups.backups.cozystack.io', '-n', NORDLINE, 'shop-1'))) {
      await untilAppReady(s, 'postgreses', 'shop', NORDLINE, 600_000);
      await createMissing(s, backupJob('shop-1', NORDLINE, 'Postgres', 'shop'));
      await createMissing(s, backupJob('legacy-1', NORDLINE, 'VMInstance', 'legacy'));
      for (const name of ['shop-1', 'legacy-1']) {
        await s.until(t(bi(`копия ${name}`, `backup ${name}`)), async () => (await getJson(s, 'backupjobs.backups.cozystack.io', '-n', NORDLINE, name))?.status?.phase === 'Succeeded', 900_000);
      }
      await s.kubectl(['delete', 'postgreses.apps.cozystack.io', '-n', NORDLINE, 'shop']);
      await s.until(t(bi('база shop удалена', 'the database shop is deleted')), async () => !(await getJson(s, 'postgreses.apps.cozystack.io', '-n', NORDLINE, 'shop')), 300_000);
    }
    s.say(t(bi('база shop удалена, копии shop-1 и legacy-1 на месте', 'the database shop is deleted, the backups shop-1 and legacy-1 are there')));
  },
  files: { 'restore.yaml': RESTORE, 'restore-vm.yaml': RESTORE_VM, 'shop.yaml': POSTGRES_SHOP },
  sample: {
    command: 'kubectl get restorejob -n tenant-c2rec-acme shop-back -o jsonpath=\'{.status.conditions[0].message}\'',
    output: 'target Postgres application not found: tenant-c2rec-acme/shop (deploy it before requesting a copy restore)',
  },
  parts: [
    {
      id: 'shop',
      title: bi('База shop', 'The database shop'),
      minutes: '0–20',
      body: [
        bi(
          'Вы работаете суперадминистратором Nordline. Убедитесь командой `kubectl get postgres,backups -n tenant-vellum-nordline`, что базы `shop` нет, а копии остались. Заготовка восстановления лежит в `restore.yaml`: примените её и прочтите, чем закончился RestoreJob, командой `kubectl get restorejob -n tenant-vellum-nordline shop-back -o yaml`. Если он завершился отказом, впишите причину в поле, закажите базу заново из `shop.yaml` с прежними значениями и восстановите копию новым RestoreJob. Когда новый RestoreJob перейдёт в `Succeeded`, шаг сам пересчитает строки таблицы `orders` в восстановленной базе. Чтобы увидеть строки своими глазами, переключитесь на администратора кластера, потому что суперадминистратору Nordline команда `kubectl exec` запрещена. Под базы назовёт `kubectl get pods -n tenant-vellum-nordline`, например `postgres-shop-1`, а строки покажет `kubectl exec -n tenant-vellum-nordline postgres-shop-1 -- psql -d shop -c \'SELECT * FROM orders\'`.',
          'You work as Nordline’s super-admin. Make sure with `kubectl get postgres,backups -n tenant-vellum-nordline` that the database `shop` is gone and the backups are left. The restore draft is in `restore.yaml`: apply it and read how the RestoreJob ended with `kubectl get restorejob -n tenant-vellum-nordline shop-back -o yaml`. If it failed, type the reason into the field, order the database again from `shop.yaml` with the former values and restore the backup with a new RestoreJob. Once the new RestoreJob reaches `Succeeded`, the step counts the rows of the table `orders` in the restored database itself. To see the rows with your own eyes, switch to the cluster administrator, because `kubectl exec` is forbidden to Nordline’s super-admin. `kubectl get pods -n tenant-vellum-nordline` names the database’s pod, for example `postgres-shop-1`, and `kubectl exec -n tenant-vellum-nordline postgres-shop-1 -- psql -d shop -c \'SELECT * FROM orders\'` shows the rows.',
        ),
        REASON,
      ],
      goals: [
        {
          id: 'reason',
          text: bi('Причина отказа первого восстановления названа', 'The reason for the first restore’s failure is named'),
          hint: bi('Примените `restore.yaml` и прочтите `status.message` RestoreJob `shop-back`.', 'Apply `restore.yaml` and read `status.message` of the RestoreJob `shop-back`.'),
          check: (f) => (failedMissing(f.c) ? filled('c2-restore-reason') : shopRestored(f.c)),
        },
        {
          id: 'shop-restored',
          text: bi('База `shop` восстановлена, и в `orders` снова три строки', 'The database `shop` is restored, and `orders` holds three rows again'),
          hint: bi('Наберите `kubectl apply -f shop.yaml`, дождитесь готовности базы и создайте RestoreJob с другим именем и тем же `backupRef: shop-1`.', 'Type `kubectl apply -f shop.yaml`, wait until the database is ready and create a RestoreJob with another name and the same `backupRef: shop-1`.'),
          why: shopWhy,
          check: (f) => shopRestored(f.c),
        },
      ],
    },
    {
      id: 'vm',
      title: bi('Машина в dev', 'The machine in dev'),
      minutes: '20–40',
      body: [
        bi(
          'Администратор Nordline просит копию машины `legacy` в `dev`, чтобы проверить на ней обновление, не трогая оригинал. Откройте `restore-vm.yaml`, впишите в `targetNamespace` пространство имён тенанта `dev`, примените файл и дождитесь, пока копия заработает рядом с оригиналом: `kubectl get vminstances -n tenant-vellum-nordline-dev`. Адреса копии и оригинала покажет `kubectl get vmi -A -o wide` от имени администратора кластера: роли тенанта не дают читать объекты VirtualMachineInstance, поэтому суперадминистратор Nordline их не видит. Копия работает с теми же учётными данными, что и оригинал, и может писать в те же очереди и базы, поэтому в настоящей работе её останавливают полем `runStrategy: Halted`, если клиент не сказал, что внешних систем она не тронет. Здесь копию остановите, когда цель отметится. Затем попробуйте восстановить ту же копию в пространство имён «Заказов», `tenant-vellum-orders`, другим RestoreJob и прочтите отказ.',
          'Nordline’s administrator asks for a copy of the machine `legacy` in `dev`, to test an update on it without touching the original. Open `restore-vm.yaml`, type the namespace of the tenant `dev` into `targetNamespace`, apply the file and wait until the copy runs next to the original: `kubectl get vminstances -n tenant-vellum-nordline-dev`. The addresses of the copy and the original are shown by `kubectl get vmi -A -o wide` as the cluster administrator: the tenant roles do not allow reading VirtualMachineInstance objects, so Nordline’s super-admin cannot see them. The copy runs with the same credentials as the original and can write into the same queues and databases, so in real work it is stopped with `runStrategy: Halted` unless the customer said it touches no external systems. Here, stop the copy once the goal ticks. Then try to restore the same backup into the namespace of Orders, `tenant-vellum-orders`, with another RestoreJob and read the refusal.',
        ),
      ],
      goals: [
        {
          id: 'vm-copy',
          text: bi('Машина `legacy` восстановлена в `tenant-vellum-nordline-dev` и работает рядом с оригиналом', 'The machine `legacy` is restored into `tenant-vellum-nordline-dev` and runs next to the original'),
          hint: bi('Впишите `tenant-vellum-nordline-dev` в `restore-vm.yaml` и наберите `kubectl apply -f restore-vm.yaml`.', 'Type `tenant-vellum-nordline-dev` into `restore-vm.yaml` and run `kubectl apply -f restore-vm.yaml`.'),
          why: vmWhy,
          check: (f) => vmCopy(f.c),
        },
        {
          id: 'cross-refused',
          text: bi('Восстановление в `tenant-vellum-orders` получило отказ о границе тенанта', 'The restore into `tenant-vellum-orders` got the refusal about the tenant boundary'),
          hint: bi('Создайте RestoreJob `legacy-to-orders` с `targetNamespace: tenant-vellum-orders`.', 'Create a RestoreJob `legacy-to-orders` with `targetNamespace: tenant-vellum-orders`.'),
          why: vmWhy,
          check: (f) => crossRefused(f.c),
        },
      ],
    },
  ],
};
