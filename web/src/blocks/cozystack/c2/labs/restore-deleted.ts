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
import { POSTGRES_SHOP, ROOM_FOR_NORDLINE, SEED_SHOP, VMDISK_LEGACY, VM_LEGACY, backupJob } from './nordline-apps';
import { NORDLINE, NORDLINE_DEV, ORDERS_NS, TREE_FULL, appIn, createMissing, getJson, ready, untilAppReady } from './vellum';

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
  placeholder: bi('цели…', 'the target…').ru,
  accept: (v, f) => !!f && failedMissing(f.c) && /(нет|не найден|не существ|отсутств|удал|not found|missing|deleted|gone|no such|doesn|does not exist)/i.test(v),
  right: bi('RestoreJob для Postgres не создаёт приложение, а восстанавливает копию в уже существующее. Цель `shop` удалена, поэтому стратегия отказала сразу и просит сначала заказать приложение.', 'A RestoreJob for Postgres does not create the application, it restores the backup into one that exists. The target `shop` is deleted, so the strategy refused at once and asks you to order the application first.'),
  wrong: (_v, f) => (f && failedMissing(f.c) ? bi('Прочтите `status.message` упавшего RestoreJob: он называет, чего не хватило.', 'Read `status.message` of the failed RestoreJob: it names what was missing.') : bi('Сначала примените `restore.yaml` и дождитесь, чем закончится восстановление.', 'Apply `restore.yaml` first and wait for the restore to finish.')),
});

const shopWhy = (f: CozyStepFacts) => {
  const a = appIn(f.c, 'Postgres', 'shop', NORDLINE);
  if (a && (String(a.spec.size ?? '1Gi') !== '1Gi' || (a.spec.version && a.spec.version !== 'v18'))) return bi('Заказ `shop` должен совпадать с исходным: том `1Gi` и версия по умолчанию `v18`. Копия восстанавливается в базу той же версии и такого же размера, иначе восстановление не сойдётся. Пересоздайте `shop` с прежними значениями.', 'The order of `shop` must match the source one: the volume `1Gi` and the default version `v18`. A backup is restored into a database of the same version and size, otherwise the restore does not converge. Recreate `shop` with the former values.');
  return undefined;
};
const vmWhy = (f: CozyStepFacts) => {
  if (restoresOf(f.c, 'legacy-1').some((j) => RENAME.test(j.message ?? ''))) return bi('Под другим именем в то же пространство имён 1.8.0 машину не восстанавливает: Velero записывает данные в тома с исходными именами. Копию рядом с оригиналом восстанавливают в другое пространство имён того же тенанта, через `options.targetNamespace`.', '1.8.0 does not restore a machine under another name into the same namespace: Velero writes the data into volumes with the original names. A copy next to the original is restored into another namespace of the same tenant, through `options.targetNamespace`.');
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
  prepare: [...SYSTEM_BUCKET, ...TREE_FULL, ROOM_FOR_NORDLINE, POSTGRES_SHOP, SEED_SHOP, VMDISK_LEGACY, VM_LEGACY],
  async setup(s) {
    if (s.reached.includes('shop-restored')) return;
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
          'Вы работаете суперадминистратором Nordline. Убедитесь командой `kubectl get postgres,backups -n tenant-vellum-nordline`, что базы `shop` нет, а копии остались. Заготовка восстановления лежит в `restore.yaml`: примените её и прочтите, чем закончился RestoreJob, командой `kubectl get restorejob -n tenant-vellum-nordline shop-back -o yaml`. Если он завершился отказом, впишите причину в поле, закажите базу заново из `shop.yaml` с прежними значениями и восстановите копию новым RestoreJob. В конце проверьте строки: `kubectl exec -n tenant-vellum-nordline postgres-shop-1 -c postgres -- psql -d shop -Atc "SELECT count(*) FROM orders"`.',
          'You work as Nordline’s super-admin. Make sure with `kubectl get postgres,backups -n tenant-vellum-nordline` that the database `shop` is gone and the backups are left. The restore draft is in `restore.yaml`: apply it and read how the RestoreJob ended with `kubectl get restorejob -n tenant-vellum-nordline shop-back -o yaml`. If it failed, type the reason into the field, order the database again from `shop.yaml` with the former values and restore the backup with a new RestoreJob. At the end check the rows: `kubectl exec -n tenant-vellum-nordline postgres-shop-1 -c postgres -- psql -d shop -Atc "SELECT count(*) FROM orders"`.',
        ),
        REASON,
      ],
      goals: [
        {
          id: 'reason',
          text: bi('Причина отказа первого восстановления названа', 'The reason of the first restore’s failure is named'),
          hint: bi('Примените `restore.yaml` и прочтите `status.message` RestoreJob `shop-back`.', 'Apply `restore.yaml` and read `status.message` of the RestoreJob `shop-back`.'),
          check: (f) => (failedMissing(f.c) ? filled('c2-restore-reason') : shopRestored(f.c)),
        },
        {
          id: 'shop-restored',
          text: bi('База shop восстановлена, и в orders снова три строки', 'The database `shop` is restored, and `orders` holds three rows again'),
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
          'Администратор Nordline просит копию машины `legacy` в `dev`, чтобы проверить на ней обновление, не трогая оригинал. Откройте `restore-vm.yaml`, впишите в `targetNamespace` пространство имён тенанта `dev`, примените файл и дождитесь, пока копия заработает рядом с оригиналом: `kubectl get vminstances -n tenant-vellum-nordline-dev`. Затем попробуйте восстановить ту же копию в пространство имён «Заказов», `tenant-vellum-orders`, другим RestoreJob и прочтите отказ.',
          'Nordline’s administrator asks for a copy of the machine `legacy` in `dev`, to test an update on it without touching the original. Open `restore-vm.yaml`, type the namespace of the tenant `dev` into `targetNamespace`, apply the file and wait until the copy runs next to the original: `kubectl get vminstances -n tenant-vellum-nordline-dev`. Then try to restore the same backup into the namespace of Orders, `tenant-vellum-orders`, with another RestoreJob and read the refusal.',
        ),
      ],
      goals: [
        {
          id: 'vm-copy',
          text: bi('Машина legacy восстановлена в tenant-vellum-nordline-dev и работает рядом с оригиналом', 'The machine `legacy` is restored into `tenant-vellum-nordline-dev` and runs next to the original'),
          hint: bi('Впишите `tenant-vellum-nordline-dev` в `restore-vm.yaml` и наберите `kubectl apply -f restore-vm.yaml`.', 'Type `tenant-vellum-nordline-dev` into `restore-vm.yaml` and type `kubectl apply -f restore-vm.yaml`.'),
          why: vmWhy,
          check: (f) => vmCopy(f.c),
        },
        {
          id: 'cross-refused',
          text: bi('Восстановление в tenant-vellum-orders получило отказ о границе тенанта', 'The restore into `tenant-vellum-orders` got the refusal about the tenant boundary'),
          hint: bi('Создайте RestoreJob `legacy-to-orders` с `targetNamespace: tenant-vellum-orders`.', 'Create a RestoreJob `legacy-to-orders` with `targetNamespace: tenant-vellum-orders`.'),
          why: vmWhy,
          check: (f) => crossRefused(f.c),
        },
      ],
    },
  ],
};
