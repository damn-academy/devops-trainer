// Trainer lesson for lesson 7: runc spec, the edited config.json, the
// running container and its memory limit, on a fresh machine.

import { bi } from '../../core/i18n';
import { S, src } from '../deep/sources';
import { RUNTIME_LAB } from './tasks-runtime';
import { explanations, lab, trainerLesson } from './shared';

export const tRuntime = trainerLesson({
  slug: 'runtime',
  title: bi('Docker, containerd и runc: кто собирает контейнер', 'Docker, containerd and runc: who assembles a container'),
  minutes: 25,
  intro: bi(
    'На этой машине нет ни Docker, ни containerd, зато есть runc и готовый корень контейнера в каталоге `/lab/bundle/rootfs`. Вы напишете для runc описание контейнера, запустите его и найдёте на хосте всё, что runc создал по этому описанию.',
    'There is neither Docker nor containerd on this machine, but there is runc and a ready container root in the directory `/lab/bundle/rootfs`. You will write a container description for runc, start the container and find on the host everything runc created from that description.',
  ),
  sources: src([S.runc, S.ociConfig, S.ociBundle], [S.ociConfig, S.runc]),
  sections: [lab('lab', RUNTIME_LAB), ...explanations('after', RUNTIME_LAB.tasks)],
});
