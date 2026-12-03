// Lesson 9 «Контейнер руками» (text-3.ru.md). Portions: the hook, the plan
// with the order of the build, then the seven steps of prior-box on one
// machine (br-lab and NAT are there from the start), the summary. No quiz:
// the final step is the check.

import { bi } from '../../core/i18n';
import type { Lesson } from '../../core/types';
import { BYHAND_LAB } from '../training/tasks-by-hand';
import { S, src } from './sources';
import { dHowto, practice, step, text, diagram } from './shared';

export const BYHAND_INTRO = bi(
  'На этой машине мост `br-lab` и NAT уже настроены так же, как в конце урока о сети. Слои образа лежат в `/lab/img`.',
  'On this machine the bridge `br-lab` and NAT are already set up the same way as at the end of the lesson on the network. The image layers are in `/lab/img`.',
);

export const byHand: Lesson = {
  id: 'deep.by-hand',
  block: 'deep',
  title: bi('Контейнер руками', 'A container by hand'),
  summary: bi(
    'Вы собрали контейнер из механизмов ядра: overlayfs дала корень, unshare — пространства имён, запись в `cgroup.procs` — лимиты, пара veth и мост — сеть, pivot_root — смену корня.',
    'You have built a container from kernel mechanisms: overlayfs gave the root, unshare the namespaces, a write to `cgroup.procs` the limits, a veth pair and a bridge the network, and pivot_root the switch of the root.',
  ),
  introduces: [],
  uses: ['deep.namespace', 'deep.overlayfs', 'deep.pivot-root', 'deep.cgroup', 'deep.veth', 'deep.bridge', 'deep.nspid', 'deep.runc'],
  tier: 'core',
  minutes: 60,
  sources: src([S.unshare, S.overlayfs, S.pivotRoot, S.cgroupV2, S.veth, S.nsenter, S.ociRuntime], [S.ruNamespacesWiki, S.ruCgroupsWiki, S.ruChrootWiki, S.unshare, S.pivotRoot]),
  sections: [
    text(
      'hook',
      'В этом уроке вы соберёте контейнер `prior-box` из всего, что прошли в модуле, без Docker, containerd и runc. У контейнера будут свои пространства имён PID, монтирования, UTS, IPC и сети, свой корень из слоёв образа, своя контрольная группа с лимитами и сеть через мост `br-lab` из урока о сети. Когда вы закончите, вы будете знать, что делает runc на каждом шаге, и сможете разобрать любой контейнер на машине кластера на части.',
      'In this lesson you will build the container `prior-box` out of everything the module has covered, without Docker, containerd or runc. The container will have its own PID, mount, UTS, IPC and network namespaces, its own root made of image layers, its own cgroup with limits, and a network through the bridge `br-lab` from the lesson on the network. When you are done, you will know what runc does at every step, and you will be able to take any container on a cluster machine apart.',
      'hook',
    ),
    text(
      'plan',
      'Порядок сборки такой. Сначала готовится всё, что находится снаружи контейнера: корень на overlayfs, контрольная группа с лимитами и мост. Затем запускается первый процесс в новых пространствах имён, и хост, пока этот процесс ждёт, переносит его в контрольную группу и проводит в его сетевое пространство имён кабель. Наконец, процесс внутри меняет корень, монтирует `/proc`, задаёт имя машины, настраивает адрес и запускает оболочку. Runc делает те же шаги в той же последовательности, и чтобы процесс не начал работу раньше, чем хост закончит подготовку, он держит его на паузе до команды `runc start`.',
      'The order of the build is this. First everything outside the container is prepared: the root on overlayfs, the cgroup with limits, and the bridge. Then the first process is started in new namespaces, and while this process waits, the host moves it into the cgroup and runs a cable into its network namespace. Finally the process inside switches the root, mounts `/proc`, sets the hostname, configures the address and starts the shell. Runc takes the same steps in the same order, and so that the process does not start working before the host has finished preparing, runc keeps it paused until the command `runc start`.',
    ),
    ...diagram(
      'deep.d.by-hand',
      bi(
        'Схема ниже раскладывает план сборки по шагам и показывает, кто выполняет каждый шаг. Шаги идут сверху вниз: слева то, что хост готовит снаружи, посередине то, что процесс делает внутри своих пространств имён, а справа поле `config.json`, по которому тот же шаг выполняет runc. Обратите внимание на линии вокруг канала `/c/prior/go`: в этом месте процесс ждёт, пока хост закончит подготовку.',
        'The diagram below breaks the build plan into steps and shows who performs each one. The steps go from top to bottom: on the left is what the host prepares outside, in the middle what the process does inside its namespaces, and on the right the `config.json` field from which runc performs the same step. Note the lines around the pipe `/c/prior/go`: at this point the process waits until the host has finished preparing.',
      ),
      dHowto(),
    ),
    step('try-rootfs', BYHAND_LAB, ['rootfs'], { intro: BYHAND_INTRO }),
    step('try-cgroup', BYHAND_LAB, ['cgroup']),
    step('try-start', BYHAND_LAB, ['start']),
    step('try-attach', BYHAND_LAB, ['attach']),
    step('try-wire', BYHAND_LAB, ['wire']),
    step('try-init', BYHAND_LAB, ['init']),
    step('try-inspect', BYHAND_LAB, ['inspect']),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Вы собрали контейнер из механизмов ядра: overlayfs дала корень, unshare — пространства имён, запись в `cgroup.procs` — лимиты, пара veth и мост — сеть, pivot_root — смену корня. Это те же шаги, что выполняет runc по `config.json`, только без урезания полномочий, seccomp и пространства имён USER, поэтому ваш `prior-box` изолирует взгляд, но не права. В домашних лабораторных вы автоматизируете эту сборку и соберёте из таких контейнеров под.',
        'You have built a container from kernel mechanisms: overlayfs gave the root, unshare the namespaces, a write to `cgroup.procs` the limits, a veth pair and a bridge the network, and pivot_root the switch of the root. These are the same steps runc takes from `config.json`, only without dropping capabilities, without seccomp and without the USER namespace, so your `prior-box` isolates the view but not the rights. In the homework labs you will automate this build and assemble a pod out of such containers.',
      ),
    },
    practice('by-hand'),
  ],
};
