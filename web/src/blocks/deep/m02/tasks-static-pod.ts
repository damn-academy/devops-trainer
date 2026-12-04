// Tasks of lesson 1 «Под из файла: kubelet без управляющего слоя»
// (module-02/text-1.ru.md, deep.static-pod). The node runs the kubelet alone:
// no API server, so everything is read through crictl and files.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, out, tag } from '../lab';
import { containers, criProbe, kubeLab, MANIFESTS, nodeMachine, readySandbox, runningCtr, sandboxes, type DeepGoal } from './node';

const POD = 'web-node-1';
export const WEB_YAML = `apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
  - name: web
    image: busybox:1.37
    command: ["sh", "-c", "while true; do echo tick $(date +%T); sleep 5; done"]`;

/** The file and the pod's sandbox: its address, the pid of pause, its network namespace and the web container's. */
const podProbe = {
  id: 'pod',
  on: 'node',
  cmd: [
    `[ -f ${MANIFESTS}/web.yaml ] && echo @file yes`,
    `id=$(crictl pods --name ${POD} --state ready -q 2>/dev/null | head -1)`,
    '[ -n "$id" ] || exit 0',
    'echo "@sandbox $id"',
    'crictl inspectp "$id" 2>/dev/null | sed -n \'s/.*"ip": "\\([0-9.]*\\)".*/@ip \\1/p\' | head -1',
    'pp=$(crictl inspectp -o go-template --template "{{.info.pid}}" "$id" 2>/dev/null)',
    '[ -n "$pp" ] && echo "@pausens $(readlink /proc/$pp/ns/net)"',
    'c=$(crictl ps --pod "$id" --name web --state running -q 2>/dev/null | head -1)',
    'cp=$(crictl inspect -o go-template --template "{{.info.pid}}" "$c" 2>/dev/null)',
    '[ -n "$cp" ] && echo "@webns $(readlink /proc/$cp/ns/net)"',
    'true',
  ].join('\n'),
};

const sb = (f: Facts) => readySandbox(f, POD);
const fileThere = (f: Facts) => tag(f, 'pod', 'file') === 'yes';

export const STATIC_TASKS: DeepGoal[] = [
  {
    id: 'write',
    prompt: bi(
      `Создайте в каталоге \`${MANIFESTS}\` файл \`web.yaml\` с описанием пода \`web\`: один контейнер \`web\` на образе \`busybox:1.37\`, который каждые пять секунд печатает слово \`tick\` и текущее время. Kubelet заметит файл сразу, но на узле в браузере от записи файла до работающего контейнера проходит около сорока секунд.`,
      `Create the file \`web.yaml\` in \`${MANIFESTS}\` with the spec of the pod \`web\`: one container \`web\` from the image \`busybox:1.37\` that prints the word \`tick\` and the current time every five seconds. The kubelet notices the file at once, but on the node in the browser about forty seconds pass from writing the file to a running container.`,
    ),
    reads: ['cri', 'pod'],
    check: {
      when: (f) => !!sb(f) && !!runningCtr(f, POD, 'web'),
      fail: [
        { if: (f) => fileThere(f) && !sb(f), say: bi('Файл на месте, но kubelet пока не запустил под. Возможно, в описании ошибка: причину kubelet пишет в свой журнал, `tail /var/log/kubelet.log`.', 'The file is there, but the kubelet has not started the pod yet. The spec may have a mistake: the kubelet writes the reason to its log, `tail /var/log/kubelet.log`.') },
        { if: (f) => !!sb(f) && !runningCtr(f, POD, 'web'), say: bi('Песочница пода создана, а контейнер `web` не работает. Проверьте имя контейнера и команду.', 'The pod sandbox exists, but the `web` container is not running. Check the container name and the command.') },
      ],
    },
    hints: {
      H1: bi('Манифест из урока подходит целиком: скопируйте его в файл.', 'The manifest from the lesson fits as it is: copy it into the file.'),
      H2: bi(`Готовый файл:\n\n\`\`\`yaml\n${WEB_YAML}\n\`\`\``, `The whole file:\n\n\`\`\`yaml\n${WEB_YAML}\n\`\`\``),
    },
    concepts: ['deep.manifest', 'deep.static-pod'],
    explain: bi(
      'Kubelet прочитал файл, назвал под `web-node-1` по имени узла и запустил его вызовами CRI без всякого API-сервера.',
      'The kubelet read the file, named the pod `web-node-1` after the node and started it with CRI calls without any API server.',
    ),
  },
  {
    id: 'pods',
    prompt: bi(
      'Найдите песочницу пода командой `crictl pods`, а его контейнер — командой `crictl ps`. Какой адрес получил под? Его покажет `crictl inspectp <идентификатор песочницы>`.',
      'Find the pod sandbox with `crictl pods` and its container with `crictl ps`. Which address did the pod get? `crictl inspectp <sandbox ID>` shows it.',
    ),
    reads: ['pod'],
    term: true,
    check: {
      when: (f) => anyOut(f, /POD ID[\s\S]*web-node-1/) && !!tag(f, 'pod', 'ip') && anyOut(f, new RegExp(`"ip": "${tag(f, 'pod', 'ip').replace(/\./g, '\\.')}"`)),
      fail: [{ if: (f) => anyOut(f, /POD ID[\s\S]*web-node-1/), say: bi('Песочницу вы нашли. Теперь передайте её идентификатор из первой колонки команде `crictl inspectp` и найдите в выводе поле `ip`.', 'You have found the sandbox. Now pass its ID from the first column to `crictl inspectp` and find the `ip` field in the output.') }],
    },
    chips: 'crictl pods',
    concepts: ['deep.crictl', 'deep.sandbox'],
    explain: bi(
      'Адрес принадлежит песочнице: его выдал модуль CNI, когда containerd выполнял вызов `RunPodSandbox`.',
      'The address belongs to the sandbox: the CNI plugin handed it out when containerd ran the `RunPodSandbox` call.',
    ),
  },
  {
    id: 'pause',
    prompt: bi(
      'Найдите на узле процесс `/pause` командой `ps` и процесс `sh` контейнера `web` и сравните их сетевые пространства имён командой `readlink /proc/<номер>/ns/net`. Одинаковые ли они?',
      'Find the `/pause` process on the node with `ps`, and the `sh` process of the `web` container, and compare their network namespaces with `readlink /proc/<number>/ns/net`. Are they the same?',
    ),
    reads: ['pod'],
    term: true,
    check: {
      when: (f) => {
        const ns = tag(f, 'pod', 'pausens');
        return !!ns && ns === tag(f, 'pod', 'webns') && anyOut(f, new RegExp(ns.replace(/[[\]]/g, '\\$&')));
      },
    },
    chips: 'ps -o pid,args | grep -E "pause|tick"',
    concepts: ['deep.sandbox'],
    explain: bi(
      'Номер сетевого пространства у обоих процессов один: пространство containerd создал для пода, контейнер `pause` его держит, а контейнер `web` в него вошёл.',
      'Both processes show the same network namespace number: containerd created the namespace for the pod, the `pause` container holds it, and the `web` container joined it.',
    ),
  },
  {
    id: 'logs',
    prompt: bi(
      'Прочитайте журнал контейнера `web` командой `crictl logs <идентификатор контейнера>`, а потом тот же журнал прямо из файла в каталоге `/var/log/pods`. Чем строки в файле отличаются от того, что показал `crictl logs`?',
      'Read the `web` container’s log with `crictl logs <container ID>`, then the same log straight from its file under `/var/log/pods`. How do the lines in the file differ from what `crictl logs` showed?',
    ),
    term: true,
    check: {
      when: (f) => anyOut(f, /^tick \d\d:\d\d:\d\d/m) && anyOut(f, /\d{4}-\d\d-\d\dT[\d:.]+Z?[+\-\d:]* stdout F tick/),
      fail: [{ if: (f) => anyOut(f, /^tick \d\d:\d\d:\d\d/m), say: bi('Журнал через crictl вы прочитали. Файл лежит в каталоге `/var/log/pods/default_web-node-1_<идентификатор>/web/`.', 'You have read the log through crictl. The file is in `/var/log/pods/default_web-node-1_<ID>/web/`.') }],
    },
    chips: 'ls -R /var/log/pods',
    concepts: ['deep.container-logs'],
    explain: bi(
      'В файле перед каждой строкой стоят время, имя потока `stdout` и буква `F`, которая значит, что строка целая. Это формат журналов CRI, и `crictl logs` с `kubectl logs` убирают эти поля при выводе.',
      'In the file every line starts with the time, the stream name `stdout` and the letter `F`, which means the line is whole. This is the CRI log format, and `crictl logs` and `kubectl logs` strip these fields when they print.',
    ),
  },
  {
    id: 'restart',
    prompt: bi(
      'Завершите процесс `sh` контейнера `web` с узла командой `kill -KILL <номер>` и через полминуты посмотрите `crictl ps -a` и `crictl pods`. Что показывает колонка ATTEMPT у контейнера, и изменился ли идентификатор песочницы?',
      'End the `sh` process of the `web` container from the node with `kill -KILL <number>` and half a minute later look at `crictl ps -a` and `crictl pods`. What does the ATTEMPT column of the container show, and did the sandbox ID change?',
    ),
    reads: ['cri'],
    after: true,
    check: {
      when: (f) => {
        const s = sb(f);
        return !!s && s.attempt === 0 && containers(f).some((c) => c.podId === s.id && c.name === 'web' && c.attempt >= 1 && c.state === 'CONTAINER_RUNNING');
      },
      fail: [{ if: (f) => !!sb(f) && !containers(f).some((c) => c.podId === sb(f)!.id && c.attempt >= 1), say: bi('Контейнер ещё не перезапускался. Сигнал TERM процесс номер 1 без обработчика не получит, поэтому нужен KILL; номер процесса покажет `ps -o pid,args | grep tick`.', 'The container has not restarted yet. Process 1 without a handler will not get TERM, so it takes KILL; `ps -o pid,args | grep tick` shows the number.') }],
    },
    chips: 'crictl ps -a',
    explain: bi(
      'Kubelet заметил, что описанный контейнер не работает, и запустил его снова в той же песочнице: номер попытки в колонке ATTEMPT вырос, а песочница, адрес и сетевое пространство остались прежними.',
      'The kubelet noticed that the container in the spec was not running and started it again in the same sandbox: the attempt number went up, while the sandbox, the address and the network namespace stayed the same.',
    ),
  },
  {
    id: 'remove',
    prompt: bi(
      'Удалите файл `web.yaml` из каталога манифестов и убедитесь командой `crictl pods`, что песочница пода остановилась: её состояние станет `NotReady`, а примерно через минуту она исчезнет из списка.',
      'Remove `web.yaml` from the manifest directory and make sure with `crictl pods` that the pod sandbox has stopped: its state becomes `NotReady`, and about a minute later it disappears from the list.',
    ),
    reads: ['cri', 'pod'],
    after: true,
    check: { when: (f) => !fileThere(f) && !sandboxes(f).some((s) => s.name === POD && s.state === 'SANDBOX_READY') && out(f, 'cri').includes('@@ctrs') },
    chips: `rm ${MANIFESTS}/web.yaml`,
    explain: bi(
      'Под больше не описан, и kubelet остановил его контейнер вызовом `StopContainer`, а песочницу вызовом `StopPodSandbox`. Удалит песочницу сборщик мусора kubelet вызовом `RemovePodSandbox` при ближайшем проходе, раз в минуту.',
      'The pod is no longer described, so the kubelet stopped its container with `StopContainer` and the sandbox with `StopPodSandbox`. The kubelet’s garbage collector removes the sandbox with `RemovePodSandbox` on its next pass, once a minute.',
    ),
  },
];

export const STATIC_LAB = kubeLab({
  id: 'static-pod',
  machines: [nodeMachine(bi('узел node-1: kubelet без управляющего слоя', 'node node-1: the kubelet without a control plane'))],
  probes: [criProbe, podProbe],
  tasks: STATIC_TASKS,
});
