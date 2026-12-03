// Trainer lesson for lesson 0: the same three goals on a fresh machine.

import { bi } from '../../core/i18n';
import { S, src } from '../deep/sources';
import { INTRO_LAB } from './tasks-intro';
import { explanations, lab, trainerLesson } from './shared';

export const tIntro = trainerLesson({
  slug: 'intro',
  title: bi('Что такое контейнер, если посмотреть на него с хоста', 'What a container is when you look at it from the host'),
  minutes: 10,
  intro: bi(
    'На этой машине Linux работает в вашем браузере, и вы на ней root. Docker здесь нет, поэтому контейнер вы запустите той же командой, которой пользуются сами контейнерные среды, — `unshare`. Она запускает программу в новых пространствах имён.',
    'On this machine Linux runs in your browser, and you are root on it. There is no Docker here, so you will start a container with the same command the container runtimes themselves rely on, `unshare`. It starts a program in new namespaces.',
  ),
  sources: src([S.unshare, S.pidNs], [S.ruNamespacesWiki, S.unshare]),
  sections: [lab('lab', INTRO_LAB), ...explanations('after', INTRO_LAB.tasks)],
});
