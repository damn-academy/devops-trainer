// Tasks of lesson 2 «Жизнь пода: фазы, перезапуски и проверки»
// (module-02/text-1.ru.md, deep.pod-life). The node starts with the kubelet
// alone; the first goal connects the control plane with `lab-api up`.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, out } from '../lab';
import { allEventsProbe, eventsOf, KUBE_SETUP, kubeLab, MANIFESTS, nodeMachine, phase, podNamed, podsProbe, ready, restarts, type DeepGoal } from './node';

const nodeProbe = { id: 'node', on: 'node', cmd: 'kubectl get node node-1 -o jsonpath=\'{range .status.conditions[?(@.type=="Ready")]}{.status}{end}\' 2>/dev/null' };

export const CRASH = `apiVersion: v1
kind: Pod
metadata:
  name: crash
spec:
  nodeName: node-1
  containers:
  - name: app
    image: busybox:1.37
    command: ["sh", "-c", "echo starting; sleep 3; echo giving up; exit 1"]`;

export const ONCE = `apiVersion: v1
kind: Pod
metadata:
  name: once
spec:
  nodeName: node-1
  restartPolicy: OnFailure
  containers:
  - name: job
    image: busybox:1.37
    command: ["sh", "-c", "echo done; exit 0"]`;

export const PROBE = `apiVersion: v1
kind: Pod
metadata:
  name: probe
spec:
  nodeName: node-1
  containers:
  - name: app
    image: busybox:1.37
    command: ["sh", "-c", "touch /tmp/alive; sleep 100000"]
    livenessProbe:
      exec: {command: ["test", "-f", "/tmp/alive"]}
      periodSeconds: 5
    readinessProbe:
      exec: {command: ["test", "-f", "/tmp/ready"]}
      periodSeconds: 5`;

const mirror = (f: Facts) => {
  const p = podNamed(f, 'web-node-1');
  return !!p?.metadata?.annotations?.['kubernetes.io/config.mirror'];
};

export const LIFE_TASKS: DeepGoal[] = [
  {
    id: 'api',
    prompt: bi(
      'Подключите к узлу управляющий слой командой `lab-api up` и проверьте командой `kubectl get nodes`, что узел `node-1` зарегистрирован и готов.',
      'Connect the control plane to the node with `lab-api up` and check with `kubectl get nodes` that the node `node-1` is registered and ready.',
    ),
    reads: ['node'],
    term: true,
    check: {
      when: (f) => out(f, 'node').trim() === 'True' && anyOut(f, /node-1\s+Ready/),
      fail: [{ if: (f) => out(f, 'node').trim() === 'True', say: bi('Управляющий слой работает, и узел готов. Осталось посмотреть на это самому командой `kubectl get nodes`.', 'The control plane is running and the node is ready. Now see it for yourself with `kubectl get nodes`.') }],
    },
    chips: 'lab-api up',
    explain: bi(
      'Kubelet получил адрес API-сервера, зарегистрировал в нём узел и теперь докладывает туда, что происходит с подами.',
      'The kubelet got the API server’s address, registered the node there and now reports what happens to the pods.',
    ),
  },
  {
    id: 'mirror',
    prompt: bi(
      `Положите в \`${MANIFESTS}\` манифест пода \`web\` из урока 1 и найдите под командой \`kubectl get pods\`. Удалите его командой \`kubectl delete pod web-node-1\` и через полминуты снова посмотрите список подов: на узле в браузере kubelet заметит удаление и вернёт зеркальный под не сразу.`,
      `Put the manifest of the pod \`web\` from lesson 1 into \`${MANIFESTS}\` and find the pod with \`kubectl get pods\`. Delete it with \`kubectl delete pod web-node-1\` and look at the pod list again half a minute later: on the node in the browser the kubelet notices the deletion and brings the mirror pod back after a while.`,
    ),
    reads: ['pods'],
    term: true,
    check: {
      when: (f) => mirror(f) && anyOut(f, /pod "web-node-1" deleted/),
      fail: [{ if: (f) => mirror(f), say: bi('Зеркальный под в API есть. Теперь удалите его через `kubectl delete pod` и посмотрите, что сделает kubelet.', 'The mirror pod is in the API. Now delete it with `kubectl delete pod` and see what the kubelet does.') }],
    },
    concepts: ['deep.static-pod'],
    explain: bi(
      'Через API удалилась только копия пода. Файл остался в каталоге, поэтому kubelet снова создал зеркальный под, а контейнеры при этом работали без перерыва.',
      'Only the pod’s copy was deleted through the API. The file stayed in the directory, so the kubelet created the mirror pod again, while the containers kept running without a break.',
    ),
  },
  {
    id: 'crash',
    prompt: bi(
      'Создайте командой `kubectl apply -f crash.yaml` под `crash`, контейнер которого через три секунды завершается с кодом 1, и наблюдайте за ним командой `kubectl get pod crash -w`, пока счётчик перезапусков не дойдёт до трёх. Затем прочитайте журнал прошлого запуска командой `kubectl logs crash --previous`.',
      'Create the pod `crash`, whose container exits with code 1 after three seconds, with `kubectl apply -f crash.yaml`, and watch it with `kubectl get pod crash -w` until the restart count reaches three. Then read the log of the previous run with `kubectl logs crash --previous`.',
    ),
    reads: ['pods'],
    term: true,
    check: {
      when: (f) => restarts(podNamed(f, 'crash'), 'app') >= 3 && anyOut(f, /CrashLoopBackOff/) && anyOut(f, /^giving up\s*$/m),
      fail: [
        { if: (f) => !podNamed(f, 'crash'), say: bi('Пода `crash` в API пока нет. Манифест есть в подсказке; не забудьте поле `nodeName: node-1`, без него под никто не назначит на узел.', 'There is no pod `crash` in the API yet. The manifest is in the hint; do not forget `nodeName: node-1`, without it nobody assigns the pod to the node.') },
        { if: (f) => restarts(podNamed(f, 'crash'), 'app') < 3, say: bi('Kubelet перезапускает контейнер с растущей задержкой: паузы составят 10, 20 и 40 секунд, и на узле в браузере третьего перезапуска придётся ждать две-три минуты.', 'The kubelet restarts the container with a growing delay: the pauses are 10, 20 and 40 seconds, and on the node in the browser the third restart takes two to three minutes to come.') },
      ],
    },
    hints: { H1: bi(`Манифест пода:\n\n\`\`\`yaml\n${CRASH}\n\`\`\``, `The pod manifest:\n\n\`\`\`yaml\n${CRASH}\n\`\`\``) },
    concepts: ['deep.restart-policy', 'deep.backoff', 'deep.crashloop'],
    explain: bi(
      'Паузы между перезапусками росли: десять секунд, двадцать, сорок. Пока kubelet выжидал, колонка STATUS показывала `CrashLoopBackOff`, а `--previous` достал журнал завершившегося запуска из файла на узле.',
      'The pauses between restarts grew: ten seconds, twenty, forty. While the kubelet waited, the STATUS column showed `CrashLoopBackOff`, and `--previous` fetched the log of the finished run from the file on the node.',
    ),
  },
  {
    id: 'onfailure',
    prompt: bi(
      'Создайте под `once` с `restartPolicy: OnFailure`, контейнер которого печатает `done` и завершается с кодом 0. Какую фазу записал kubelet, покажет `kubectl get pod once -o jsonpath=\'{.status.phase}\'`. Что при этом показывает колонка STATUS в `kubectl get pod once`, и перезапускается ли контейнер?',
      'Create the pod `once` with `restartPolicy: OnFailure`, whose container prints `done` and exits with code 0. `kubectl get pod once -o jsonpath=\'{.status.phase}\'` shows which phase the kubelet recorded. What does the STATUS column of `kubectl get pod once` show meanwhile, and is the container restarted?',
    ),
    reads: ['pods'],
    check: {
      when: (f) => phase(podNamed(f, 'once')) === 'Succeeded' && podNamed(f, 'once')?.spec?.restartPolicy === 'OnFailure',
      fail: [{ if: (f) => !!podNamed(f, 'once') && podNamed(f, 'once')?.spec?.restartPolicy !== 'OnFailure', say: bi('Под создан с другой политикой перезапуска. Задайте поле `restartPolicy` у пода, в его разделе `spec`; удалите под и создайте заново.', 'The pod was created with another restart policy. Set the `restartPolicy` field on the pod, in its `spec`; delete the pod and create it again.') }],
    },
    hints: { H1: bi(`Манифест пода:\n\n\`\`\`yaml\n${ONCE}\n\`\`\``, `The pod manifest:\n\n\`\`\`yaml\n${ONCE}\n\`\`\``) },
    concepts: ['deep.pod-phase', 'deep.restart-policy'],
    explain: bi(
      'Код 0 при политике `OnFailure` значит, что работа сделана: kubelet не перезапустил контейнер, и под перешёл в фазу `Succeeded`. Колонка STATUS показывает не фазу, а причину завершения контейнера, `Completed`.',
      'Code 0 under the `OnFailure` policy means the job is done: the kubelet did not restart the container, and the pod moved to the `Succeeded` phase. The STATUS column shows not the phase but the reason the container ended, `Completed`.',
    ),
  },
  {
    id: 'liveness',
    prompt: bi(
      'Создайте под `probe` с проверкой жизнеспособности, которая каждые пять секунд проверяет файл `/tmp/alive`. Удалите этот файл внутри контейнера командой `kubectl exec probe -- rm /tmp/alive` и найдите в выводе `kubectl describe pod probe` событие о том, что проверка не прошла.',
      'Create the pod `probe` with a liveness probe that checks the file `/tmp/alive` every five seconds. Remove the file inside the container with `kubectl exec probe -- rm /tmp/alive` and find the event about the failed probe in the output of `kubectl describe pod probe`.',
    ),
    reads: ['pods', 'events'],
    term: true,
    check: {
      when: (f) => restarts(podNamed(f, 'probe'), 'app') >= 1 && eventsOf(f, 'probe').some((e) => e.reason === 'Unhealthy' && /Liveness/.test(e.message)) && anyOut(f, /Liveness probe failed/),
      fail: [{ if: (f) => !!podNamed(f, 'probe') && restarts(podNamed(f, 'probe'), 'app') === 0, say: bi('Контейнер пока не перезапускался. Kubelet ждёт трёх неудачных проверок подряд, это пятнадцать секунд после удаления файла, а потом ещё полминуты срока остановки: процесс номер 1 контейнера, `sleep`, сигнал TERM не слышит. Всего около сорока пяти секунд.', 'The container has not restarted yet. The kubelet waits for three failed probes in a row, which is fifteen seconds after the file is removed, and then half a minute of the grace period: the container’s process 1, `sleep`, does not hear TERM. About forty-five seconds in all.') }],
    },
    hints: { H1: bi(`Манифест пода, он пригодится и для следующего шага:\n\n\`\`\`yaml\n${PROBE}\n\`\`\``, `The pod manifest, which the next step uses too:\n\n\`\`\`yaml\n${PROBE}\n\`\`\``) },
    concepts: ['deep.liveness', 'deep.events'],
    explain: bi(
      'После трёх неудачных проверок подряд kubelet послал контейнеру TERM, полминуты ждал, потому что процесс номер 1 сигнал не слышит, завершил контейнер сигналом KILL и запустил его снова. При запуске команда контейнера опять создала `/tmp/alive`, и проверка стала проходить.',
      'After three failed probes in a row the kubelet sent the container TERM, waited half a minute because process 1 does not hear the signal, ended the container with KILL and started it again. On start the container’s command created `/tmp/alive` again, and the probe began to pass.',
    ),
  },
  {
    id: 'readiness',
    prompt: bi(
      'У того же пода `probe` есть проверка готовности по файлу `/tmp/ready`. Посмотрите колонку READY в `kubectl get pod probe`, создайте файл командой `kubectl exec probe -- touch /tmp/ready` и через десять секунд посмотрите снова.',
      'The same pod `probe` has a readiness probe on the file `/tmp/ready`. Look at the READY column of `kubectl get pod probe`, create the file with `kubectl exec probe -- touch /tmp/ready` and look again ten seconds later.',
    ),
    reads: ['pods'],
    term: true,
    check: {
      when: (f) => ready(podNamed(f, 'probe'), 'app') && anyOut(f, /\bprobe\s+0\/1\s+Running/) && anyOut(f, /\bprobe\s+1\/1\s+Running/),
      fail: [{ if: (f) => ready(podNamed(f, 'probe'), 'app'), say: bi('Под уже готов. Посмотрите на него командой `kubectl get pod probe`, чтобы увидеть 1/1 в колонке READY.', 'The pod is ready already. Look at it with `kubectl get pod probe` to see 1/1 in the READY column.') }],
    },
    concepts: ['deep.readiness'],
    explain: bi(
      'Пока файла не было, контейнер работал, но считался неготовым, и никто его не перезапускал. Когда проверка прошла, kubelet пометил под готовым.',
      'While there was no file, the container was running but counted as not ready, and nobody restarted it. Once the probe passed, the kubelet marked the pod ready.',
    ),
  },
];

export const LIFE_LAB = kubeLab({
  id: 'pod-life',
  machines: [nodeMachine(bi('узел node-1, к которому вы подключите управляющий слой', 'node node-1, to which you connect the control plane'), KUBE_SETUP, true)],
  probes: [nodeProbe, podsProbe, allEventsProbe],
  tasks: LIFE_TASKS,
});

/** Used by the tests: the reference manifests of the lesson. */
export const LIFE_MANIFESTS = { CRASH, ONCE, PROBE };
