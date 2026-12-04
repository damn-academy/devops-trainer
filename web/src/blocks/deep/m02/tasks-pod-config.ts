// Tasks of lesson 3 «Настройки и общие файлы пода: ConfigMap, Secret и
// emptyDir» (module-02/text-2.ru.md, deep.pod-config). The control plane is
// connected at boot.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, out } from '../lab';
import { API_SETUP, ctrSpec, kubeLab, nodeMachine, podNamed, podsProbe, running, type DeepGoal } from './node';

export const CFG = `apiVersion: v1
kind: Pod
metadata:
  name: cfg
spec:
  nodeName: node-1
  containers:
  - name: web
    image: busybox:1.37
    command: ["sleep", "100000"]
    env:
    - name: LOG_LEVEL
      valueFrom:
        configMapKeyRef: {name: web-config, key: LOG_LEVEL}
    volumeMounts:
    - name: config
      mountPath: /etc/web
  volumes:
  - name: config
    configMap:
      name: web-config`;

export const SEC = `apiVersion: v1
kind: Pod
metadata:
  name: sec
spec:
  nodeName: node-1
  containers:
  - name: web
    image: busybox:1.37
    command: ["sleep", "100000"]
    volumeMounts:
    - name: creds
      mountPath: /run/creds
  volumes:
  - name: creds
    secret:
      secretName: web-secret`;

export const PAIR = `apiVersion: v1
kind: Pod
metadata:
  name: pair
spec:
  nodeName: node-1
  containers:
  - name: writer
    image: busybox:1.37
    command: ["sh", "-c", "while true; do date +%T >> /data/log; sleep 2; done"]
    volumeMounts: [{name: shared, mountPath: /data}]
  - name: reader
    image: busybox:1.37
    command: ["sh", "-c", "tail -F /data/log"]
    volumeMounts: [{name: shared, mountPath: /data}]
  volumes:
  - name: shared
    emptyDir: {}`;

/** The ConfigMap and the Secret of the lesson, and the last lines the reader container printed. */
const objProbe = {
  id: 'obj',
  on: 'node',
  cmd: [
    "echo \"@cm $(kubectl get configmap web-config -o jsonpath='{.data.LOG_LEVEL}' 2>/dev/null)\"",
    "echo \"@secret $(kubectl get secret web-secret -o jsonpath='{.data.password}' 2>/dev/null)\"",
    "kubectl logs pair -c reader --tail=3 2>/dev/null | sed 's/^/@reader /'",
    'true',
  ].join('\n'),
};
const tagOf = (f: Facts, t: string) => (new RegExp(`^@${t} ?(.*)$`, 'm').exec(out(f, 'obj'))?.[1] ?? '').trim();

const cfgFromConfigMap = (f: Facts) => {
  const p = podNamed(f, 'cfg');
  const c = ctrSpec(p, 'web');
  const env = (c?.env ?? []).find((e: any) => e.name === 'LOG_LEVEL');
  const vol = (p?.spec?.volumes ?? []).find((v: any) => v.configMap?.name === 'web-config');
  const mounted = vol && (c?.volumeMounts ?? []).some((m: any) => m.name === vol.name);
  return env?.valueFrom?.configMapKeyRef?.name === 'web-config' && !!mounted && running(p, 'web');
};

export const CONFIG_TASKS: DeepGoal[] = [
  {
    id: 'configmap',
    prompt: bi(
      'Создайте ConfigMap `web-config` с ключом `LOG_LEVEL=debug` и под `cfg`, который получает этот ключ переменной окружения `LOG_LEVEL` и одновременно видит весь ConfigMap файлами в каталоге `/etc/web`. Проверьте оба способа командами `kubectl exec cfg -- printenv LOG_LEVEL` и `kubectl exec cfg -- cat /etc/web/LOG_LEVEL`.',
      'Create the ConfigMap `web-config` with the key `LOG_LEVEL=debug` and the pod `cfg`, which gets that key as the environment variable `LOG_LEVEL` and at the same time sees the whole ConfigMap as files in `/etc/web`. Check both ways with `kubectl exec cfg -- printenv LOG_LEVEL` and `kubectl exec cfg -- cat /etc/web/LOG_LEVEL`.',
    ),
    reads: ['pods', 'obj'],
    term: true,
    check: {
      when: (f) => cfgFromConfigMap(f) && anyOut(f, /^debug\s*$/m),
      fail: [
        { if: (f) => tagOf(f, 'cm') === '', say: bi('ConfigMap `web-config` с ключом `LOG_LEVEL` пока нет: `kubectl create configmap web-config --from-literal=LOG_LEVEL=debug`.', 'There is no ConfigMap `web-config` with the key `LOG_LEVEL` yet: `kubectl create configmap web-config --from-literal=LOG_LEVEL=debug`.') },
        { if: (f) => !!podNamed(f, 'cfg') && !cfgFromConfigMap(f), say: bi('Под `cfg` есть, но в его описании нет либо переменной из `configMapKeyRef`, либо тома с ConfigMap, смонтированного в контейнер. Описание пода не меняется: удалите под и создайте заново.', 'The pod `cfg` exists, but its spec lacks either the variable from `configMapKeyRef` or a ConfigMap volume mounted into the container. A pod spec does not change: delete the pod and create it again.') },
      ],
    },
    hints: { H1: bi(`Манифест пода:\n\n\`\`\`yaml\n${CFG}\n\`\`\``, `The pod manifest:\n\n\`\`\`yaml\n${CFG}\n\`\`\``) },
    concepts: ['deep.configmap'],
    explain: bi(
      'Одно и то же значение пришло в контейнер двумя путями: kubelet записал его в переменные окружения при создании контейнера и положил файлом в том.',
      'The same value reached the container by two paths: the kubelet wrote it into the environment when it created the container and put it as a file into the volume.',
    ),
  },
  {
    id: 'envfile',
    prompt: bi(
      'Поменяйте значение в ConfigMap на `info` командой `kubectl patch configmap web-config -p \'{"data":{"LOG_LEVEL":"info"}}\'` (или в редакторе: `kubectl edit configmap web-config`) и примерно через минуту снова прочитайте переменную и файл в поде `cfg`. Что изменилось, а что нет? Посмотрите и на сам каталог: `kubectl exec cfg -- ls -la /etc/web`.',
      'Change the value in the ConfigMap to `info` with `kubectl patch configmap web-config -p \'{"data":{"LOG_LEVEL":"info"}}\'` (or in an editor: `kubectl edit configmap web-config`) and about a minute later read the variable and the file in the pod `cfg` again. What changed and what did not? Look at the directory itself as well: `kubectl exec cfg -- ls -la /etc/web`.',
    ),
    reads: ['obj', 'pods'],
    term: true,
    check: {
      when: (f) => tagOf(f, 'cm') === 'info' && anyOut(f, /^info/m) && anyOut(f, /LOG_LEVEL -> \.\.data\/LOG_LEVEL/),
      fail: [
        { if: (f) => tagOf(f, 'cm') !== 'info', say: bi('В ConfigMap пока записано другое значение. Нужно значение `info`.', 'The ConfigMap still holds another value. It has to be `info`.') },
        { if: (f) => !anyOut(f, /^info/m), say: bi('Kubelet обновляет файлы тома не сразу, обычно в пределах минуты. Подождите и прочитайте файл снова.', 'The kubelet does not update the volume files at once, usually within a minute. Wait and read the file again.') },
      ],
    },
    explain: bi(
      'Файл стал `info`, потому что kubelet подменил ссылку `..data` на новую версию. Переменная осталась `debug`: процесс получил её при запуске, и до перезапуска контейнера она не изменится.',
      'The file became `info` because the kubelet swapped the `..data` link to the new version. The variable stayed `debug`: the process got it at start, and it will not change until the container restarts.',
    ),
  },
  {
    id: 'secret',
    prompt: bi(
      'Создайте Secret `web-secret` с ключом `password` командой `kubectl create secret generic web-secret --from-literal=password=hunter2` и под `sec`, который получает его файлами в каталоге `/run/creds`. Посмотрите, как значение записано в API, раскодируйте его командой `base64 -d` и проверьте командой `kubectl exec sec -- mount`, на какой файловой системе лежит `/run/creds`.',
      'Create the Secret `web-secret` with the key `password` using `kubectl create secret generic web-secret --from-literal=password=hunter2`, and the pod `sec`, which gets it as files in `/run/creds`. See how the value is stored in the API, decode it with `base64 -d`, and check with `kubectl exec sec -- mount` which file system `/run/creds` is on.',
    ),
    reads: ['obj', 'pods'],
    term: true,
    check: {
      when: (f) => tagOf(f, 'secret') !== '' && running(podNamed(f, 'sec'), 'web') && (podNamed(f, 'sec')?.spec?.volumes ?? []).some((v: any) => v.secret?.secretName === 'web-secret') && anyOut(f, /^hunter2\s*$/m) && anyOut(f, /tmpfs on \/run\/creds/),
      fail: [{ if: (f) => !podNamed(f, 'sec'), say: bi('Пода `sec` пока нет; его манифест есть в подсказке.', 'There is no pod `sec` yet; its manifest is in the hint.') }],
    },
    hints: { H1: bi(`Манифест пода:\n\n\`\`\`yaml\n${SEC}\n\`\`\``, `The pod manifest:\n\n\`\`\`yaml\n${SEC}\n\`\`\``) },
    concepts: ['deep.secret'],
    explain: bi(
      'В API пароль записан в base64, и раскодировать его может любой, кто прочитал Secret. Файлы же kubelet положил в tmpfs, поэтому на диск узла пароль не попал.',
      'In the API the password is stored in base64, and anyone who reads the Secret can decode it. The files, however, the kubelet put into a tmpfs, so the password never reached the node’s disk.',
    ),
  },
  {
    id: 'shared',
    prompt: bi(
      'Создайте под `pair` из двух контейнеров с общим томом emptyDir: контейнер `writer` каждые две секунды дописывает время в файл `/data/log`, а контейнер `reader` выводит этот файл командой `tail -F`. Прочитайте журнал контейнера `reader` командой `kubectl logs pair -c reader`.',
      'Create the pod `pair` of two containers with a shared emptyDir volume: the `writer` container appends the time to `/data/log` every two seconds, and the `reader` container prints that file with `tail -F`. Read the `reader` container’s log with `kubectl logs pair -c reader`.',
    ),
    reads: ['pods', 'obj'],
    term: true,
    check: {
      when: (f) => {
        const p = podNamed(f, 'pair');
        const vol = (p?.spec?.volumes ?? []).find((v: any) => v.emptyDir);
        const both = !!vol && ['writer', 'reader'].every((n) => (ctrSpec(p, n)?.volumeMounts ?? []).some((m: any) => m.name === vol.name));
        return both && /^@reader \d\d:\d\d:\d\d/m.test(out(f, 'obj')) && anyOut(f, /^\d\d:\d\d:\d\d\s*$/m);
      },
    },
    hints: { H1: bi(`Манифест пода:\n\n\`\`\`yaml\n${PAIR}\n\`\`\``, `The pod manifest:\n\n\`\`\`yaml\n${PAIR}\n\`\`\``) },
    concepts: ['deep.emptydir'],
    explain: bi(
      'Корни у контейнеров разные, но каталог `/data` в обоих — один и тот же каталог пода на узле, поэтому строки writer видны reader.',
      'The containers have different roots, but `/data` in both is the same pod directory on the node, so the writer’s lines are visible to the reader.',
    ),
  },
];

export const CONFIG_LAB = kubeLab({
  id: 'pod-config',
  machines: [nodeMachine(bi('узел node-1 с управляющим слоем', 'node node-1 with the control plane'), API_SETUP)],
  probes: [podsProbe, objProbe],
  tasks: CONFIG_TASKS,
});

export const CONFIG_MANIFESTS = { CFG, SEC, PAIR };
