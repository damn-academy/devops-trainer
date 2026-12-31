// Module 6, the lab lesson «Верните базу клиента» (lab c2.restore-deleted,
// built by the lab task on the C2 engine). Start: Nordline has a backup of
// shop with three rows in the table orders and a backup of the machine
// legacy; the customer deleted shop and writes a ticket; Nordline's
// administrator asks for a copy of the machine in dev. Goals: the first
// RestoreJob (if the learner made one) failed and the learner named why; an
// empty shop with the same values ordered, the restore done, three rows in it;
// the machine restored into tenant-vellum-nordline-dev, running next to the
// original; a restore into tenant-vellum-orders refused at the tenant
// boundary. Wrong paths: shop ordered with another major version or a
// smaller volume (the hint says a Postgres backup is restored only into the
// same major version, MajorVersionMismatch in
// internal/backupcontroller/cnpgstrategy_controller.go:2021–2047, and needs a
// volume no smaller than the source; a larger volume is valid); the machine
// restored under another name into the same namespace (the check shows the
// 1.8.0 refusal). C2-DESIGN «Модуль 6»; golden stand-c2-2026-12-24/03.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../shared';

export const labRestoreDeleted: Lesson = {
  id: `${BLOCK}.lab-restore-deleted`,
  block: BLOCK,
  title: bi('Лабораторная работа «Верните базу клиента»', 'Lab: give the customer their database back'),
  summary: bi(
    'Вы возвращаете Nordline удалённую базу из копии, восстанавливаете копию его машины в дочерний тенант и проверяете, что в соседний тенант копия не попадает.',
    'You give Nordline back a deleted database from a backup, restore a copy of its machine into a child tenant and check that the copy does not get into a sibling tenant.',
  ),
  introduces: [],
  uses: ['cozy.restore-job', 'cozy.restore-target', 'cozy.tenant-restore-boundary', 'cozy.velero', 'cozy.backup-job'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.restoreJobTypes, S.veleroStrategy, S.backupDocs]),
  sections: [
    text(
      'why',
      'Восстановление проверяют на учебной платформе до того, как оно понадобится на работающей платформе, потому что в день аварии каждая минута простоя клиента стоит денег, а ошибки в порядке действий отнимают эти минуты.',
      'Restoring is practiced on a training platform before it is needed in earnest, because on the day of an outage every minute of the customer’s downtime costs money, and mistakes in the order of steps take exactly those minutes.',
      'hook',
    ),
    text(
      'what',
      'У Nordline есть копия базы `shop` с тремя строками в таблице `orders` и копия машины `legacy`. Клиент удалил `shop` и пишет обращение. Верните базу так, чтобы в ней снова были три строки, и если первая попытка восстановления завершится отказом, назовите его причину. Потом выполните просьбу администратора Nordline: восстановите машину в `tenant-vellum-nordline-dev`, чтобы она работала рядом с оригиналом, и убедитесь, что восстановить её в `tenant-vellum-orders` нельзя.',
      'Nordline has a backup of the database `shop` with three rows in the table `orders` and a backup of the machine `legacy`. The customer deleted `shop` and writes a ticket. Bring the database back so that it holds the three rows again, and if the first restore attempt fails, say why. Then do what Nordline’s administrator asks: restore the machine into `tenant-vellum-nordline-dev` so that it runs next to the original, and make sure it cannot be restored into `tenant-vellum-orders`.',
    ),
    lab('c2.restore-deleted'),
    ...after(
      text(
        'saw',
        'Если вы заказали `shop` с другой мажорной версией PostgreSQL или с томом меньше прежнего, подсказка показала, что копия Postgres восстанавливается только в базу той же мажорной версии и данным нужен том не меньше исходного. Том больше прежнего восстановлению не мешает. Если вы восстанавливали машину под другим именем в то же пространство имён, проверка показала отказ, которым отвечает Cozystack 1.8.0: Velero записывает данные в тома с исходными именами, и копию под новым именем нужно восстанавливать в другое пространство имён.',
        'If you ordered `shop` with another PostgreSQL major version or a smaller volume, the hint showed that a Postgres backup is restored only into the same major version and that the data needs a volume no smaller than the source, while a larger volume does not get in the restore’s way. If you restored the machine under another name into the same namespace, the check showed the refusal of Cozystack 1.8.0: Velero writes the data into volumes with the original names, and a copy under a new name has to be restored into another namespace.',
        'review',
      ),
      text(
        'saw-next',
        'Первый RestoreJob без существующей цели завершился отказом сразу, и база вернулась только после заказа пустого `shop` и нового RestoreJob. Копия машины в `dev` получила свой адрес и заняла квоту дочернего тенанта, а восстановление в «Заказы» стратегия отклонила, потому что «Заказы» лежат за границей тенанта Nordline.',
        'The first RestoreJob without an existing target failed at once, and the database came back only after an empty `shop` was ordered and a new RestoreJob created. The machine’s copy in `dev` got its own address and counted against the child tenant’s quota, while the strategy refused the restore into Orders at the tenant boundary.',
        'review',
      ),
    ),
  ],
};
