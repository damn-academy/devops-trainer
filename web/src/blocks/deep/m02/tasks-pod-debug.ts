// Tasks of lesson 5 «Отладка пода: события, журналы и ephemeral-контейнер»
// (module-02/text-2.ru.md, deep.pod-debug). At boot the control plane is
// connected and the pod `quiet` runs from lab/noshell:1, an image with one
// static executable, /server, and nothing else (`lab-pods quiet`). Its
// UPSTREAM comes from the ConfigMap quiet-config, which gets a new value right
// after the start: the pod spec shows only the reference, the ConfigMap the
// new value, and the process keeps the old one.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut } from '../lab';
import { API_SETUP, kubeLab, nodeMachine, podNamed, podsProbe, restarts, type DeepGoal } from './node';

/** The value the process starts with; `lab-pods quiet` then puts QUIET_NEW into the ConfigMap. */
export const QUIET_UPSTREAM = 'http://10.20.0.7:8200';
export const QUIET_NEW = 'http://10.20.0.9:8200';

export const QUIET = `apiVersion: v1
kind: Pod
metadata:
  name: quiet
spec:
  nodeName: node-1
  containers:
  - name: web
    image: lab/noshell:1
    imagePullPolicy: Never
    env:
    - name: UPSTREAM
      valueFrom:
        configMapKeyRef: {name: quiet-config, key: UPSTREAM}`;

const quiet = (f: Facts) => podNamed(f, 'quiet');
const ephemerals = (f: Facts): any[] => quiet(f)?.spec?.ephemeralContainers ?? [];

export const DEBUG_TASKS: DeepGoal[] = [
  {
    id: 'noshell',
    prompt: bi(
      'Под `quiet` работает, но что у него внутри, не видно. Попробуйте войти в него командой `kubectl exec -it quiet -- sh`. Что ответил kubectl?',
      'The pod `quiet` is running, but you cannot see what is inside. Try to get into it with `kubectl exec -it quiet -- sh`. What did kubectl answer?',
    ),
    term: true,
    check: { when: (f) => anyOut(f, /executable file .?sh.? not found|"sh": executable file not found|sh: no such file or directory|OCI runtime exec failed/i) },
    explain: bi(
      'В образе нет оболочки: `kubectl exec` запускает программу из корня контейнера, а в этом корне лежит только `/server`.',
      'The image has no shell: `kubectl exec` starts a program from the container’s root, and that root holds only `/server`.',
    ),
  },
  {
    id: 'debug',
    prompt: bi(
      'Добавьте в под отладочный контейнер командой `kubectl debug -it quiet --image=busybox:1.37 -- sh` и посмотрите в нём `ps` и `ip addr`. Видны ли процессы приложения, и какой у контейнера адрес? Выйдите командой `exit` и сравните адрес с колонкой IP в `kubectl get pod quiet -o wide`.',
      'Add a debugging container to the pod with `kubectl debug -it quiet --image=busybox:1.37 -- sh` and run `ps` and `ip addr` in it. Can you see the application’s processes, and what address does the container have? Leave with `exit` and compare the address with the IP column of `kubectl get pod quiet -o wide`.',
    ),
    reads: ['pods'],
    term: true,
    check: {
      when: (f) => ephemerals(f).length > 0 && restarts(quiet(f), 'web') === 0 && anyOut(f, /inet \d+\.\d+\.\d+\.\d+/),
      fail: [{ if: (f) => ephemerals(f).length > 0 && restarts(quiet(f), 'web') > 0, say: bi('Контейнер приложения перезапускался, а отладка не должна его трогать. Удалите под командой `kubectl delete pod quiet`, создайте заново командой `lab-pods quiet` и попробуйте ещё раз.', 'The application container restarted, and debugging must not touch it. Delete the pod with `kubectl delete pod quiet`, recreate it with `lab-pods quiet` and try again.') }],
    },
    concepts: ['deep.ephemeral'],
    explain: bi(
      'Адрес у отладочного контейнера тот же, что у пода: он вошёл в песочницу. А процессов приложения он не видит, потому что пространство PID у него своё.',
      'The debugging container has the same address as the pod: it joined the sandbox. But it does not see the application’s processes, because its PID namespace is its own.',
    ),
  },
  {
    id: 'target',
    prompt: bi(
      'Переменная `UPSTREAM` приложения берёт значение из ConfigMap `quiet-config`, и в описании пода (`kubectl get pod quiet -o yaml`) видна только ссылка на него. Посмотрите значение в самом ConfigMap командой `kubectl get configmap quiet-config -o yaml`. Затем добавьте ещё один отладочный контейнер, на этот раз с флагом `--target=web`, и найдите в нём значение, с которым работает процесс приложения: `tr \'\\0\' \'\\n\' < /proc/1/environ`. Совпадают ли два адреса?',
      'The application’s `UPSTREAM` variable takes its value from the ConfigMap `quiet-config`, and the pod spec (`kubectl get pod quiet -o yaml`) shows only a reference to it. Look at the value in the ConfigMap itself with `kubectl get configmap quiet-config -o yaml`. Then add one more debugging container, this time with `--target=web`, and find in it the value the application’s process works with: `tr \'\\0\' \'\\n\' < /proc/1/environ`. Do the two addresses match?',
    ),
    reads: ['pods'],
    term: true,
    check: {
      when: (f) => ephemerals(f).some((e) => e.targetContainerName === 'web') && anyOut(f, new RegExp(`UPSTREAM=${QUIET_UPSTREAM.replace(/[.:/]/g, '\\$&')}`)),
      fail: [{ if: (f) => ephemerals(f).length > 0 && !ephemerals(f).some((e) => e.targetContainerName === 'web'), say: bi('Отладочный контейнер есть, но без `--target=web`, поэтому `/proc/1` в нём — это его собственная оболочка.', 'There is a debugging container, but without `--target=web`, so `/proc/1` in it is its own shell.') }],
    },
    hints: { H1: bi('Команда целиком: `kubectl debug -it quiet --image=busybox:1.37 --target=web -- sh`.', 'The whole command: `kubectl debug -it quiet --image=busybox:1.37 --target=web -- sh`.') },
    concepts: ['deep.ephemeral'],
    explain: bi(
      'С флагом `--target` отладочный контейнер вошёл в пространство PID приложения, и процесс номер 1 в нём — это `/server`. Через его `/proc/1/environ` видны переменные, с которыми приложение запустилось. Адрес там старый, а в ConfigMap уже новый: kubelet подставляет значение из ConfigMap в переменную окружения один раз, при создании контейнера, и процесс не узнает об изменении, пока контейнер не создадут заново.',
      'With `--target` the debugging container joined the application’s PID namespace, and process number 1 in it is `/server`. Its `/proc/1/environ` shows the variables the application was started with. The address there is the old one, while the ConfigMap already holds the new one: the kubelet puts a ConfigMap value into an environment variable once, when it creates the container, and the process does not learn of the change until the container is created again.',
    ),
  },
];

export const DEBUG_LAB = kubeLab({
  id: 'pod-debug',
  machines: [nodeMachine(bi('узел node-1 с управляющим слоем и подом quiet', 'node node-1 with the control plane and the pod quiet'), [...API_SETUP, 'lab-pods quiet >/dev/null 2>&1; true'])],
  probes: [podsProbe],
  tasks: DEBUG_TASKS,
});

export const DEBUG_MANIFESTS = { QUIET };
