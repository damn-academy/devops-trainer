// Trainer lesson for lesson 2: signals to PID 1, exit codes and a zombie on a
// fresh machine. The lead's text has no terminal introduction for this lesson,
// so the intro is the first paragraph of the hook.

import { bi } from '../../core/i18n';
import { S, src } from '../deep/sources';
import { PID1_LAB } from './tasks-pid1';
import { explanations, lab, trainerLesson } from './shared';

export const tPid1 = trainerLesson({
  slug: 'pid1',
  title: bi('Процесс номер 1: сигналы и зомби', 'Process number 1: signals and zombies'),
  minutes: 20,
  intro: bi(
    'Вы останавливаете контейнер командой `docker stop`, и она думает ровно десять секунд, а потом сообщает, что контейнер завершился с кодом 137. В Kubernetes то же самое занимает тридцать секунд, и каждая выкладка новой версии растягивается на полминуты на каждый под. Приложение при этом не зависло и ничего не обрабатывало. Причина в том, что приложение в контейнере стало процессом номер 1, а этот номер в Linux особенный.',
    'You stop a container with `docker stop`, and it thinks for exactly ten seconds, then reports that the container exited with code 137. In Kubernetes the same takes thirty seconds, and every rollout of a new version stretches by half a minute per pod. The application had not hung and was not processing anything. The reason is that the application in the container became process number 1, and in Linux this number is special.',
  ),
  sources: src([S.pidNs, S.signal, S.wait], [S.pidNs, S.signal, S.wait]),
  sections: [lab('lab', PID1_LAB), ...explanations('after', PID1_LAB.tasks)],
});
