// Trainer lesson for lesson 1: the five namespace goals on a fresh machine.

import { bi } from '../../core/i18n';
import { S, src } from '../deep/sources';
import { NS_LAB } from './tasks-ns';
import { explanations, lab, trainerLesson } from './shared';

export const tNs = trainerLesson({
  slug: 'ns',
  title: bi('Пространства имён: что процесс видит', 'Namespaces: what a process sees'),
  minutes: 20,
  intro: bi(
    'Вы root на машине с ядром Linux в вашем браузере. В этом задании вы создадите пространства имён разных типов и заглянете в них с хоста.',
    'You are root on a machine with a Linux kernel in your browser. In this task you will create namespaces of different types and look into them from the host.',
  ),
  sources: src([S.unshare, S.nsenter, S.lsns, S.utsNs], [S.ruNamespacesWiki, S.unshare, S.nsenter]),
  sections: [lab('lab', NS_LAB), ...explanations('after', NS_LAB.tasks)],
});
