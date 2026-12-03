// Trainer lesson for lesson 5: the group `lab` with its limits, the OOM
// killer, throttling under cpu.max and the process limit on a fresh machine;
// pressure (experienced) on a separate fresh machine with the group already
// made.

import { bi } from '../../core/i18n';
import { S, src } from '../deep/sources';
import { CGROUPS_LAB } from './tasks-cgroups';
import { subLab } from './lab';
import { explanations, lab, trainerLesson } from './shared';

const MAIN = subLab(CGROUPS_LAB, 'cgroups', ['create', 'limits', 'enter', 'oom', 'throttle', 'pids']);
const PRESSURE = subLab(CGROUPS_LAB, 'cgroups-pressure', ['pressure'], {
  autostart: false,
  setup: ['mkdir -p /sys/fs/cgroup/lab'],
  intro: bi('Это отдельная машина, на которой группа `lab` уже создана.', 'This is a separate machine on which the group `lab` already exists.'),
});

export const tCgroups = trainerLesson({
  slug: 'cgroups',
  title: bi('Контрольные группы: сколько процесс потребляет', 'Cgroups: how much a process uses'),
  minutes: 30,
  intro: bi(
    'Вы root на машине с cgroup v2. Вы создадите группу `lab`, дадите ей лимиты, перенесёте в неё оболочку и вызовете в ней OOM, троттлинг и упор в предел процессов.',
    'You are root on a machine with cgroup v2. You will create the group `lab`, give it limits, move a shell into it and cause an OOM, throttling and a hit on the process limit in it.',
  ),
  sources: src([S.cgroupV2, S.cgroupsMan, S.psi], [S.ruCgroupsWiki, S.cgroupV2]),
  sections: [lab('lab', MAIN), ...explanations('after', MAIN.tasks), lab('lab-pressure', PRESSURE, ['experienced'])],
});
