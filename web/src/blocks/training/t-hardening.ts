// Trainer lesson for lesson 8: capabilities with capsh and the comparison with
// the runc container prior-box, on a fresh machine.

import { bi } from '../../core/i18n';
import { S, src } from '../deep/sources';
import { HARDENING_LAB } from './tasks-hardening';
import { explanations, lab, trainerLesson } from './shared';

export const tHardening = trainerLesson({
  slug: 'hardening',
  title: bi('Что ещё делает runc: полномочия, seccomp и скрытые пути', 'What else runc does: capabilities, seccomp and hidden paths'),
  minutes: 20,
  intro: bi(
    'Контейнер, который вы соберёте руками в следующем уроке, будет изолировать взгляд, но не права. Процесс в нём увидит только свои процессы, свою сеть и свои файлы, но останется полноценным root хоста: сможет загрузить модуль ядра, перемонтировать файловую систему или прочитать память ядра через `/proc/kcore`. Runc и контейнерные среды поверх изоляции взгляда урезают права процесса ещё несколькими механизмами. Без них контейнер был бы ширмой, а не границей.',
    'The container you will build by hand in the next lesson will isolate the view but not the rights. A process in it will see only its own processes, its own network and its own files, yet it will stay a full root of the host: it can load a kernel module, remount a filesystem or read the kernel’s memory through `/proc/kcore`. On top of isolating the view, runc and the container runtimes cut down the process’s rights with several more mechanisms. Without them a container would be a screen, not a boundary.',
  ),
  uses: ['deep.capability', 'deep.seccomp', 'deep.no-new-privs', 'deep.runc'],
  sources: src([S.capabilities, S.seccomp, S.runc], [S.ruCapsArch, S.capabilities, S.seccomp]),
  sections: [lab('lab', HARDENING_LAB), ...explanations('after', HARDENING_LAB.tasks)],
});
