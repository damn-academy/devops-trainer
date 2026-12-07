// Presenter layer of lesson deep.hardening (session 6, with deep.by-hand).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const HARDENING_PRESENTER: Record<string, PresenterNote> = {
  hook: {
    minutes: 2,
    note: bi(
      'Запустите машину урока сейчас: на ней при загрузке сам запускается контейнер `prior-box` через runc, и к заданию он уже будет работать.',
      'Start the lesson machine now: when it boots, it starts the container `prior-box` through runc by itself, and it will be running by the time of the task.',
    ),
  },
  caps: {
    minutes: 5,
    note: bi(
      'Покажите на своей машине с Docker `docker run --rm alpine grep Cap /proc/self/status` и `capsh --decode` для маски `CapEff`: в списке четырнадцать полномочий.',
      'On your own machine with Docker show `docker run --rm alpine grep Cap /proc/self/status` and `capsh --decode` for the `CapEff` mask: the list has fourteen capabilities.',
    ),
  },
  'try-caps': {
    minutes: 8,
    note: bi('Сюда входит загрузка машины урока.', 'This includes booting the lesson machine.'),
    answer: bi(
      'У оболочки root на хосте в `CapEff` полная маска, и `capsh --decode` перечисляет все полномочия. В оболочке, запущенной через `capsh --drop=cap_net_admin --`, команда `ip link set lo down` отвечает `RTNETLINK answers: Operation not permitted`: пользователь тот же, root, но полномочия `CAP_NET_ADMIN` у процесса нет.',
      'The root shell on the host has the full mask in `CapEff`, and `capsh --decode` lists every capability. In the shell started through `capsh --drop=cap_net_admin --`, `ip link set lo down` answers `RTNETLINK answers: Operation not permitted`: the user is still root, but the process lacks `CAP_NET_ADMIN`.',
    ),
  },
  'quiz-caps': {
    minutes: 3,
    answer: bi(
      'Монтирование требует `CAP_SYS_ADMIN`, а у процесса контейнера его по умолчанию нет. `privileged: true` возвращает процессу все полномочия и все устройства хоста и снимает seccomp, AppArmor и скрытые пути.',
      'Mounting requires `CAP_SYS_ADMIN`, which the container’s process does not have by default. `privileged: true` gives the process all capabilities and all of the host’s devices back and lifts seccomp, AppArmor and the hidden paths.',
    ),
  },
  seccomp: {
    minutes: 3,
    note: bi(
      'Если спросят, почему профиль seccomp не включён в Kubernetes сам, ответьте, что `RuntimeDefault` включают явно в `securityContext` или настройкой kubelet.',
      'If asked why the seccomp profile is not on by itself in Kubernetes, answer that `RuntimeDefault` is turned on explicitly in `securityContext` or with a kubelet setting.',
    ),
  },
  lsm: {
    minutes: 3,
    skip: bi(
      'Скажите одной фразой, что AppArmor и SELinux проверяют обращения по своим правилам, а runc прячет `/proc/kcore` и похожие пути и ставит флаг `no_new_privs`; таблица в следующей порции перечисляет всё это.',
      'Say in one sentence that AppArmor and SELinux check accesses against their own rules, while runc hides `/proc/kcore` and similar paths and sets the `no_new_privs` flag; the table in the next portion lists all of this.',
    ),
  },
  table: {
    minutes: 2,
    note: bi(
      'Таблица — это итог урока одним взглядом. Обратите внимание на правый столбец: это то, чего не хватает контейнеру, который слушатели соберут в следующем уроке.',
      'The table is the lesson at a glance. Point to the right column: it is what the container the learners build in the next lesson lacks.',
    ),
  },
  'd-security-intro': { minutes: 1 },
  'd-security': {
    minutes: 3,
    skip: bi(
      'Таблица перед схемой говорит то же самое; переходите к сравнению с контейнером runc.',
      'The table before the diagram says the same; go on to the comparison with the runc container.',
    ),
  },
  'try-compare': {
    minutes: 5,
    note: bi(
      'Контейнер `prior-box` собран из шаблона `runc spec`, а в шаблоне нет фильтра seccomp. Поэтому строка `Seccomp` у обоих процессов покажет 0, хотя у контейнера Docker там было бы 2; скажите об этом до того, как зал спросит.',
      'The container `prior-box` is built from the `runc spec` template, and the template has no seccomp filter. So the `Seccomp` line shows 0 for both processes, although a Docker container would show 2 there; say so before the room asks.',
    ),
    answer: bi(
      'У процесса `prior-box` в `CapEff` маска `0000000020000420`, то есть три полномочия шаблона: `CAP_AUDIT_WRITE`, `CAP_KILL` и `CAP_NET_BIND_SERVICE`, и `NoNewPrivs: 1`. У оболочки из `unshare` полная маска и `NoNewPrivs: 0`: пространства имён права не урезают.',
      'The `prior-box` process has the mask `0000000020000420` in `CapEff`, that is, the template’s three capabilities, `CAP_AUDIT_WRITE`, `CAP_KILL` and `CAP_NET_BIND_SERVICE`, and `NoNewPrivs: 1`. The shell from `unshare` has the full mask and `NoNewPrivs: 0`: namespaces do not reduce rights.',
    ),
  },
  summary: { minutes: 1 },
};
