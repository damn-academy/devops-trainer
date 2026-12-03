// Trainer lesson for lesson 3: the overlay root from the image layers and
// pivot_root on a fresh machine; the experienced «escape» from chroot in a
// lab of its own, where the overlay is mounted in advance.

import { bi } from '../../core/i18n';
import { S, src } from '../deep/sources';
import { ROOTFS_ESCAPE_LAB, ROOTFS_MAIN_LAB } from './tasks-rootfs';
import { explanations, lab, trainerLesson } from './shared';

export const tRootfs = trainerLesson({
  slug: 'rootfs',
  title: bi('Своё дерево монтирования и корень из образа', 'The container’s own mount tree and its root filesystem'),
  minutes: 25,
  intro: bi(
    'В каталоге `/lab/img` лежат два слоя маленького образа: `base` с корнем на основе busybox и `app` с приложением. Вы соберёте из них корень контейнера и смените на него корень.',
    'The directory `/lab/img` holds two layers of a small image: `base`, with a root based on busybox, and `app`, with the application. You will build the container’s root from them and switch the root to it.',
  ),
  sources: src([S.overlayfs, S.pivotRoot, S.chroot, S.mountNs], [S.ruChrootWiki, S.overlayfs, S.pivotRoot]),
  sections: [
    lab('lab', ROOTFS_MAIN_LAB),
    ...explanations('after', ROOTFS_MAIN_LAB.tasks),
    lab('lab-escape', ROOTFS_ESCAPE_LAB, ['experienced']),
    ...explanations('after-escape', ROOTFS_ESCAPE_LAB.tasks, ['experienced']),
  ],
});
