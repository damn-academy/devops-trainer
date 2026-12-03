// Homework lab deep.m06.lab-restore (cluster simulator, Velero): a backup
// plan that is tested before it is needed. The learner makes a backup with
// the volume data, proves it by restoring it next to the live namespace under
// another name, checks the data matches, and sets up nightly backups.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import { practiceLesson } from '../practice';
import { veleroBackup, VELERO_SETUP, backup, done, restores } from './l7-velero';
import { bound, obj, objs, pvc, ready, sawOut, term } from './shared';
import { V, srcs } from './sources';

const shopDb = (f: Facts) => obj(f, 'Pod', 'db', 'shop');
/** The live shop was left alone: `db` runs in `shop`, and no restore wrote into `shop` itself. */
const untouched = (f: Facts) => ready(shopDb(f)) && !restores(f).some((r) => !r.spec?.namespaceMapping?.shop);
const withData = (f: Facts, name: string) => {
  const b = backup(f, name);
  return done(b) && (b?.spec?.defaultVolumesToFsBackup === true || objs(f, 'PodVolumeBackup', 'velero').some((p) => p.metadata?.labels?.['velero.io/backup-name'] === name));
};

export const labRestore: Lesson = practiceLesson({
  id: 'deep.m06.lab-restore',
  title: bi('Лабораторная модуля 6: проверенная резервная копия', 'Module 6 lab: a tested backup'),
  theory: { slug: 'velero-backup', title: veleroBackup.title },
  summary: bi('Сделать копию магазина вместе с данными тома, доказать её восстановлением рядом с работающим магазином и включить ночные копии.', 'Back up the shop together with its volume data, prove the backup by restoring it next to the running shop, and turn on nightly backups.'),
  minutes: 30,
  sources: srcs([V.velero, V.veleroFsb, V.veleroRestore]),
  uses: ['deep.velero', 'deep.fs-backup', 'deep.backup-location', 'deep.pvc'],
  intro: bi(
    'Копия, из которой ни разу не восстанавливались, — надежда, а не копия. В кластере работает магазин в пространстве имён `shop`: под `db` хранит заказы в `/data/orders.txt` на заявке `orders`. Velero установлен, место хранения копий `default` настроено. Сделайте копию, проверьте её на деле и поставьте копирование на расписание, а работающий магазин при этом не трогайте.',
    'A backup that has never been restored from is a hope, not a backup. The cluster runs a shop in the namespace `shop`: pod `db` keeps orders in `/data/orders.txt` on the claim `orders`. Velero is installed and the backup location `default` is configured. Make a backup, test it for real and put backups on a schedule, leaving the running shop alone meanwhile.',
  ),
  sections: [...term('lab', VELERO_SETUP, [
    {
      id: 'backup',
      prompt: bi('Копия `shop-check` пространства имён `shop` завершена и содержит файлы тома.', 'The backup `shop-check` of the namespace `shop` has completed and contains the volume’s files.'),
      check: {
        when: (f) => withData(f, 'shop-check'),
        fail: [{ if: (f) => done(backup(f, 'shop-check')) && !withData(f, 'shop-check'), say: bi('Копия завершилась, но тома в ней только как объекты: файлов `orders.txt` в ней нет. Удалите её и сделайте заново с копированием томов.', 'The backup completed, but the volume is in it only as an object: there are no `orders.txt` files in it. Delete it and make it again with volume backup.') }],
      },
    },
    {
      id: 'proof',
      prompt: bi('Копия `shop-check` восстановлена в пространство имён `shop-test`, под `db` там работает и читает те же заказы, что и в `shop`, а под `db` в `shop` не пересоздавался.', 'The backup `shop-check` is restored into the namespace `shop-test`, pod `db` runs there and reads the same orders as in `shop`, and pod `db` in `shop` was not recreated.'),
      check: {
        when: (f) => restores(f).some((r) => r.spec?.backupName === 'shop-check' && r.spec?.namespaceMapping?.shop === 'shop-test' && done(r)) && bound(pvc(f, 'orders', 'shop-test')) && ready(obj(f, 'Pod', 'db', 'shop-test')) && sawOut(f, /order-1\s+order-2/) && untouched(f),
        fail: [{ if: (f) => !untouched(f), say: bi('Работающий магазин в `shop` задет: под `db` там пересоздан или удалён. Проверять копию нужно рядом, под другим именем пространства имён.', 'The running shop in `shop` was touched: pod `db` there was recreated or deleted. A backup is tested next to it, under another namespace name.') }],
      },
    },
    {
      id: 'schedule',
      prompt: bi('Каждую ночь в 03:00 Velero делает копию `shop` с файлами томов и хранит каждую копию семь дней.', 'Every night at 03:00 Velero backs up `shop` with the volumes’ files and keeps each backup for seven days.'),
      check: {
        when: (f) => objs(f, 'Schedule', 'velero').some((s) => /^0 3 \* \* \*$/.test(s.spec?.schedule ?? '') && (s.spec?.template?.includedNamespaces ?? []).includes('shop') && s.spec?.template?.defaultVolumesToFsBackup === true && /^168h(0m0s)?$/.test(s.spec?.template?.ttl ?? '')),
      },
    },
  ], bi('Кластер с Velero и работающим магазином в `shop`.', 'A cluster with Velero and a running shop in `shop`.'))],
});
