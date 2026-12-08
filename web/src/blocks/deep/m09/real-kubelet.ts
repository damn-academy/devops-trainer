// A real node for lesson 1 of module 9: the v86 machine of module 2
// (profile lab-kube, scripts/lab-kube) with containerd and a real kubelet
// running one static pod. Here the learner stops the kubelet and sees with
// crictl that the containers keep running, then starts it again. The lab
// needs no kubeadm, so it runs in the browser in every environment.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, tag } from '../lab';
import { WEB_YAML } from '../m02/tasks-static-pod';
import { containers, criProbe, KUBE_SETUP, kubeLab, MANIFESTS, nodeMachine, type DeepGoal } from '../m02/node';

/** The kubelet's pid while it runs (scripts/lab-kube/kubelet-start writes /run/kubelet.pid). */
const kubeletProbe = { id: 'kubelet', on: 'node', cmd: 'p=$(cat /run/kubelet.pid 2>/dev/null); [ -n "$p" ] && kill -0 "$p" 2>/dev/null && echo "@pid $p"; true' };

const pid = (f: Facts | undefined) => (f ? tag(f, 'kubelet', 'pid') : '');
const webRunning = (f: Facts) => containers(f).some((c) => c.name === 'web' && c.state === 'CONTAINER_RUNNING');

const TASKS: DeepGoal[] = [
  {
    id: 'config',
    prompt: bi(
      'Выведите конфигурацию kubelet этого узла, `/var/lib/kubelet/config.yaml`, и найдите в ней каталог статических подов.',
      'Print this node’s kubelet configuration, `/var/lib/kubelet/config.yaml`, and find the static pod directory in it.',
    ),
    reads: [],
    term: true,
    check: { when: (f) => anyOut(f, /staticPodPath: \/etc\/kubernetes\/manifests/) },
    hints: { H1: bi('Файл короткий, его можно вывести целиком командой `cat`.', 'The file is short; `cat` prints it whole.') },
    concepts: ['deep.kubelet-config'],
    explain: bi(
      'Эту конфигурацию kubelet прочитал при запуске. На узле кластера kubeadm файл лежит там же и устроен так же, только в нём больше полей.',
      'The kubelet read this configuration when it started. On a node of a kubeadm cluster the file is in the same place and looks the same, only with more fields.',
    ),
  },
  {
    id: 'stopped',
    prompt: bi(
      'Остановите kubelet: на этой машине нет systemd, и номер его процесса лежит в `/run/kubelet.pid`. Затем посмотрите командой `crictl ps`, что стало с контейнером `web` статического пода.',
      'Stop the kubelet: this machine has no systemd, and its process number is in `/run/kubelet.pid`. Then look with `crictl ps` at what happened to the `web` container of the static pod.',
    ),
    reads: ['kubelet', 'cri'],
    term: true,
    check: {
      when: (f) => !pid(f) && webRunning(f) && anyOut(f, /CONTAINER\s+IMAGE[\s\S]*\sweb\s/),
      fail: [{ if: (f) => !pid(f) && webRunning(f), say: bi('kubelet остановлен. Теперь посмотрите на контейнеры командой `crictl ps`.', 'The kubelet is stopped. Now look at the containers with `crictl ps`.') }],
    },
    hints: {
      H1: bi('Процессу передают сигнал завершения командой `kill` с его номером.', 'A process is sent the termination signal with `kill` and its number.'),
      H2: bi('`kill $(cat /run/kubelet.pid)`, затем `crictl ps`.', '`kill $(cat /run/kubelet.pid)`, then `crictl ps`.'),
    },
    concepts: ['deep.kubelet', 'deep.containerd'],
    explain: bi(
      'Контейнер `web` работает и без kubelet: его держат containerd и shim, а kubelet только приводил узел к описанию подов. Пока kubelet остановлен, упавший контейнер никто не перезапустит и никто не доложит о нём API-серверу.',
      'The `web` container runs without the kubelet too: containerd and the shim keep it, and the kubelet only brought the node in line with the pod descriptions. While the kubelet is stopped, nobody restarts a crashed container and nobody reports it to the API server.',
    ),
  },
  {
    id: 'back',
    prompt: bi(
      'Запустите kubelet снова программой `/usr/libexec/dt/lab-kube/kubelet-start` и убедитесь командой `crictl ps`, что контейнер `web` остался прежним: его не перезапускали.',
      'Start the kubelet again with `/usr/libexec/dt/lab-kube/kubelet-start` and check with `crictl ps` that the `web` container is the same one: it was not restarted.',
    ),
    reads: ['kubelet', 'cri'],
    term: true,
    // A kubelet that runs again, under a new pid: the learner has stopped and started it.
    check: { when: (f, s) => !!pid(f) && pid(f) !== pid(s) && webRunning(f) && anyOut(f, /CONTAINER\s+IMAGE/) },
    hints: { H1: bi('Программа запуска не требует аргументов.', 'The start program takes no arguments.') },
    concepts: ['deep.kubelet'],
    explain: bi(
      'Запущенный kubelet нашёл работающий контейнер, сверил его с описанием пода и оставил как есть. На узле кластера kubeadm то же делает `systemctl start kubelet`.',
      'The started kubelet found the running container, compared it with the pod description and left it as it was. On a node of a kubeadm cluster `systemctl start kubelet` does the same.',
    ),
  },
];

export const KUBELET_REAL_LAB = kubeLab({
  id: 'm09-kubelet-real',
  machines: [nodeMachine(bi('узел node-1: kubelet и containerd со статическим подом web', 'node node-1: the kubelet and containerd with the static pod web'), [...KUBE_SETUP, `cat > ${MANIFESTS}/web.yaml <<'EOF'\n${WEB_YAML}\nEOF`])],
  probes: [criProbe, kubeletProbe],
  tasks: TASKS,
});
