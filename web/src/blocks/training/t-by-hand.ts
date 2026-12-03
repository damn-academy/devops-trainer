// Trainer lesson for lesson 9: the whole build of prior-box in one lab, on a
// fresh machine with br-lab and NAT in place.

import { bi } from '../../core/i18n';
import { BYHAND_INTRO } from '../deep/l9-by-hand';
import { S, src } from '../deep/sources';
import { BYHAND_LAB } from './tasks-by-hand';
import { explanations, lab, trainerLesson } from './shared';

export const tByHand = trainerLesson({
  slug: 'by-hand',
  title: bi('Контейнер руками', 'A container by hand'),
  minutes: 45,
  intro: BYHAND_INTRO,
  uses: ['deep.overlayfs', 'deep.pivot-root', 'deep.cgroup', 'deep.veth', 'deep.namespace'],
  sources: src([S.unshare, S.overlayfs, S.pivotRoot, S.cgroupV2, S.nsenter], [S.ruNamespacesWiki, S.ruCgroupsWiki, S.unshare, S.pivotRoot]),
  sections: [lab('lab', BYHAND_LAB), ...explanations('after', BYHAND_LAB.tasks)],
});
