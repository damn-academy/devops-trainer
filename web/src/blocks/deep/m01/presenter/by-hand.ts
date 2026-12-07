// Presenter layer of lesson deep.by-hand (session 6, after deep.hardening).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const BY_HAND_PRESENTER: Record<string, PresenterNote> = {
  hook: {
    minutes: 2,
    note: bi(
      'У урока своя машина, на ней мост `br-lab` и NAT уже настроены. Запустите её сейчас, пока рассказываете план, и попросите учеников сделать то же самое.',
      'The lesson has its own machine, with the bridge `br-lab` and NAT already set up. Start it now, while you go through the plan, and ask the learners to do the same.',
    ),
  },
  plan: {
    minutes: 3,
    note: bi(
      'Нарисуйте план на доске тремя колонками: снаружи, внутри и поле `config.json`. Слушатели будут возвращаться к нему на каждом задании.',
      'Draw the plan on the board in three columns: outside, inside and the `config.json` field. Learners come back to it at every task.',
    ),
  },
  'd-by-hand-intro': { minutes: 1 },
  'd-by-hand': {
    minutes: 3,
    note: bi(
      'Задержитесь на канале `/c/prior/go`: процесс контейнера ждёт в нём строку, пока хост переносит его в контрольную группу и проводит сеть. Если это понятно до заданий, вопрос «а почему он висит» на задании `try-start` не возникнет.',
      'Dwell on the pipe `/c/prior/go`: the container’s process waits in it for a line while the host moves it into the cgroup and wires the network. If this is clear before the tasks, the question “why is it hanging” will not come up at the `try-start` task.',
    ),
  },
  'try-rootfs': {
    minutes: 6,
    note: bi('Сюда входит загрузка машины урока.', 'This includes booting the lesson machine.'),
    answer: bi(
      '`mount -t overlay overlay -o lowerdir=/lab/img/app:/lab/img/base,upperdir=…,workdir=… /c/prior/merged`: верхний слой образа `/lab/img/app` в `lowerdir` пишется первым.',
      '`mount -t overlay overlay -o lowerdir=/lab/img/app:/lab/img/base,upperdir=…,workdir=… /c/prior/merged`: the topmost image layer, `/lab/img/app`, comes first in `lowerdir`.',
    ),
  },
  'try-cgroup': {
    minutes: 4,
    answer: bi(
      'В `/sys/fs/cgroup/prior-box` записаны `memory.max` 67108864, `cpu.max` `50000 100000` и `pids.max` 32.',
      '`/sys/fs/cgroup/prior-box` has `memory.max` 67108864, `cpu.max` `50000 100000` and `pids.max` 32.',
    ),
  },
  'try-start': {
    minutes: 4,
    note: bi(
      'После этого задания терминал кажется зависшим только тем, кто запустил `unshare` без `&`: процесс ждёт строку в канале. Пусть такие ученики нажмут Ctrl-C и повторят команду в фоне.',
      'After this task the terminal looks frozen only to those who started `unshare` without `&`: the process waits for a line in the pipe. Ask them to press Ctrl-C and repeat the command in the background.',
    ),
  },
  'try-attach': {
    minutes: 3,
    answer: bi(
      'Номер процесса `sh`, который ждёт канал, записан в `/sys/fs/cgroup/prior-box/cgroup.procs`, и `/proc/<номер>/cgroup` показывает `0::/prior-box`.',
      'The PID of the `sh` that waits on the pipe is written into `/sys/fs/cgroup/prior-box/cgroup.procs`, and `/proc/<PID>/cgroup` shows `0::/prior-box`.',
    ),
  },
  'try-wire': { minutes: 5 },
  'try-init': {
    minutes: 10,
    note: bi(
      'Самое долгое задание модуля. Если отстающие не успевают, покажите на проекторе подсказку H2 с готовым скриптом и разберите его строку за строкой: каждая строка — шаг из уроков о корне и о сети.',
      'The longest task of the module. If the slower learners cannot keep up, show hint H2 with the ready script on the projector and go through it line by line: every line is a step from the lessons on the root filesystem and on the network.',
    ),
    answer: bi(
      'После записи строки в канал (`echo go > /c/prior/go`) контейнер называется `prior-box`, его корень — overlayfs из `/c/prior/merged`, у него адрес `10.200.0.10/24`, и хост пингует его, а он пингует мост.',
      'After a line is written into the pipe (`echo go > /c/prior/go`), the container is called `prior-box`, its root filesystem is the overlayfs from `/c/prior/merged`, it has the address `10.200.0.10/24`, the host can ping it, and it can ping the bridge.',
    ),
  },
  'try-inspect': {
    minutes: 4,
    answer: bi(
      'В `/proc/<номер>/status` строка `NSpid` показывает два числа, номер на хосте и 1; `lsns -p` перечисляет собственные пространства имён контейнера; `/proc/<номер>/cgroup` показывает `0::/prior-box`; `nsenter --target <номер> --net ip addr` показывает адрес `10.200.0.10/24`.',
      'In `/proc/<PID>/status` the `NSpid` line shows two numbers, the PID on the host and 1; `lsns -p` lists the container’s own namespaces; `/proc/<PID>/cgroup` shows `0::/prior-box`; `nsenter --target <PID> --net ip addr` shows the address `10.200.0.10/24`.',
    ),
  },
  summary: { minutes: 1 },
};
