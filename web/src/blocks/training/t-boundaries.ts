// Trainer lesson for lesson 4: the user namespace of eve and the files of
// /proc that namespaces leave shared, on a fresh machine.

import { bi } from '../../core/i18n';
import { S, src } from '../deep/sources';
import { BOUNDARIES_LAB } from './tasks-boundaries';
import { explanations, lab, trainerLesson } from './shared';

export const tBoundaries = trainerLesson({
  slug: 'boundaries',
  title: bi('Чего пространства имён не изолируют', 'What namespaces do not isolate'),
  minutes: 15,
  intro: bi(
    'Вы root на машине Linux, которая работает в браузере. Сначала вы станете обычным пользователем и получите права root внутри собственного пространства имён USER, а потом проверите, какие сведения о машине видны из оболочки во всех остальных пространствах имён.',
    'You are root on a Linux machine that runs in the browser. First you will become an ordinary user and get root’s rights inside your own USER namespace, and then you will check which facts about the machine are visible from a shell in all the other namespaces.',
  ),
  sources: src([S.userNs, S.namespaces, S.k8sUserNs], [S.ruNamespacesWiki, S.userNs]),
  sections: [lab('lab', BOUNDARIES_LAB), ...explanations('after', BOUNDARIES_LAB.tasks)],
});
