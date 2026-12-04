// Tasks of lesson 4 «Порядок запуска и остановки пода»
// (module-02/text-2.ru.md, deep.pod-order). The control plane is connected
// at boot.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, outs } from '../lab';
import { API_SETUP, cstatus, ctrSpec, kubeLab, nodeMachine, podNamed, podsProbe, running, type DeepGoal } from './node';

export const WEB = `apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  nodeName: node-1
  terminationGracePeriodSeconds: 20
  initContainers:
  - name: prepare
    image: busybox:1.37
    command: ["sh", "-c", "echo prepared > /data/ready; sleep 30"]
    volumeMounts: [{name: data, mountPath: /data}]
  - name: shipper
    image: busybox:1.37
    restartPolicy: Always
    command: ["sh", "-c", "touch /data/app.log; tail -F /data/app.log & trap 'sleep 1; exit 0' TERM; wait"]
    volumeMounts: [{name: data, mountPath: /data}]
  containers:
  - name: app
    image: busybox:1.37
    command: ["sh", "-c", "trap 'echo bye >> /data/app.log; exit 0' TERM; cat /data/ready >> /data/app.log; while true; do date +%T >> /data/app.log; sleep 2; done"]
    lifecycle:
      preStop:
        exec: {command: ["sleep", "5"]}
    volumeMounts: [{name: data, mountPath: /data}]
  volumes:
  - name: data
    emptyDir: {}`;

const web = (f: Facts) => podNamed(f, 'web');
const isSidecar = (f: Facts) => (web(f)?.spec?.initContainers ?? []).some((c: any) => c.restartPolicy === 'Always');
const preStopSleep = (f: Facts): number => {
  const cmd: string[] = ctrSpec(web(f), 'app')?.lifecycle?.preStop?.exec?.command ?? [];
  const m = /sleep\s+(\d+)/.exec(cmd.join(' '));
  return m ? Number(m[1]) : 0;
};
/** Seconds of the longest `time kubectl delete pod web` the learner ran (busybox and bash formats). */
export const deleteSeconds = (f: Facts): number => {
  let best = 0;
  for (const o of outs(f)) {
    if (!/pod "web" deleted/.test(o)) continue;
    const m = /real\s+(?:(\d+)m\s*)?([\d.]+)s/.exec(o);
    if (m) best = Math.max(best, Number(m[1] ?? 0) * 60 + Number(m[2]));
  }
  return best;
};

export const ORDER_TASKS: DeepGoal[] = [
  {
    id: 'init',
    prompt: bi(
      'Создайте под `web` из манифеста в подсказке и сразу следите за ним одной строкой: `kubectl apply -f web.yaml; kubectl get pod web -w`. Какие значения проходит колонка STATUS, пока полминуты работает init-контейнер `prepare`? Слежение остановит Ctrl+C. Что приложение нашло в общем томе, покажет `kubectl logs web -c shipper`.',
      'Create the pod `web` from the manifest in the hint and watch it right away in one line: `kubectl apply -f web.yaml; kubectl get pod web -w`. Which values does the STATUS column go through while the init container `prepare` runs for half a minute? Ctrl+C stops the watch. `kubectl logs web -c shipper` shows what the application found in the shared volume.',
    ),
    reads: ['pods'],
    term: true,
    check: {
      when: (f) => cstatus(web(f), 'prepare', 'initContainerStatuses')?.state?.terminated?.exitCode === 0 && anyOut(f, /Init:0\/2/) && anyOut(f, /^prepared\s*$/m),
      fail: [{ if: (f) => !web(f), say: bi('Пода `web` пока нет. Возьмите манифест из подсказки целиком.', 'There is no pod `web` yet. Take the manifest from the hint as it is.') }],
    },
    hints: { H1: bi(`Манифест пода:\n\n\`\`\`yaml\n${WEB}\n\`\`\``, `The pod manifest:\n\n\`\`\`yaml\n${WEB}\n\`\`\``) },
    concepts: ['deep.init-container'],
    explain: bi(
      'Полминуты под стоял в `Init:0/2`: kubelet ждал, пока `prepare` завершится с кодом 0. Файл, который `prepare` положил в общий том, приложение прочитало при запуске.',
      'For half a minute the pod stood at `Init:0/2`: the kubelet waited for `prepare` to exit with code 0. At start the application read the file that `prepare` had put into the shared volume.',
    ),
  },
  {
    id: 'sidecar',
    prompt: bi(
      'Посмотрите на под `web` командой `kubectl get pod web`: сколько контейнеров в колонке READY? Найдите спутник `shipper` в выводе `kubectl describe pod web`. В каком он списке и почему работает, хотя init-контейнеры должны завершаться?',
      'Look at the pod `web` with `kubectl get pod web`: how many containers are in the READY column? Find the `shipper` sidecar in the output of `kubectl describe pod web`. Which list is it in, and why is it running although init containers are supposed to exit?',
    ),
    reads: ['pods'],
    term: true,
    check: {
      when: (f) => isSidecar(f) && running(web(f), 'shipper', 'initContainerStatuses') && running(web(f), 'app') && anyOut(f, /\bweb\s+2\/2\s+Running/) && anyOut(f, /Init Containers:[\s\S]*shipper/),
      fail: [{ if: (f) => !!web(f) && !isSidecar(f), say: bi('В этом поде нет init-контейнера с `restartPolicy: Always`. Удалите под и создайте его из манифеста в подсказке первого шага.', 'This pod has no init container with `restartPolicy: Always`. Delete the pod and create it from the manifest in the first step’s hint.') }],
    },
    concepts: ['deep.sidecar'],
    explain: bi(
      'Спутник записан в списке init-контейнеров с `restartPolicy: Always`. Kubelet запустил его в свою очередь среди init-контейнеров, но ждать завершения не стал, и спутник работает рядом с приложением: READY показывает 2/2.',
      'The sidecar is written in the init container list with `restartPolicy: Always`. The kubelet started it in its place among the init containers but did not wait for it to exit, so the sidecar runs beside the application: READY shows 2/2.',
    ),
  },
  {
    id: 'prestop',
    prompt: bi(
      'Найдите у контейнера `app` хук preStop и срок остановки пода командой `kubectl get pod web -o yaml`. Сколько секунд пройдёт от команды удаления до сигнала TERM и сколько всего может занять остановка?',
      'Find the preStop hook of the `app` container and the pod’s grace period with `kubectl get pod web -o yaml`. How many seconds pass from the delete command to the TERM signal, and how long can the whole stop take?',
    ),
    reads: ['pods'],
    term: true,
    check: { when: (f) => preStopSleep(f) > 0 && anyOut(f, /preStop:/) && anyOut(f, /terminationGracePeriodSeconds: \d+/) },
    concepts: ['deep.prestop', 'deep.grace-period'],
    explain: bi(
      'Хук `sleep 5` идёт первым, и только после него приложение получает TERM. Весь путь ограничен сроком `terminationGracePeriodSeconds: 20`, в который входит и хук.',
      'The `sleep 5` hook comes first, and only after it does the application get TERM. The whole path is limited by `terminationGracePeriodSeconds: 20`, which includes the hook.',
    ),
  },
  {
    id: 'grace',
    prompt: bi(
      'Запустите чтение журнала спутника в фоне: `kubectl logs -f web -c shipper &`. Знак `&` в конце оставляет команду работать, а терминал возвращает вам, и строки журнала будут появляться в нём же. Затем удалите под и засеките время: `time kubectl delete pod web`. Сколько секунд заняло удаление и какой была последняя строка в журнале спутника?',
      'Start following the sidecar’s log in the background: `kubectl logs -f web -c shipper &`. The `&` at the end keeps the command running and gives the terminal back to you, and the log lines keep appearing in it. Then delete the pod and time it: `time kubectl delete pod web`. How many seconds did the deletion take, and what was the last line in the sidecar’s log?',
    ),
    reads: ['pods'],
    term: true,
    after: true,
    check: {
      when: (f) => !web(f) && deleteSeconds(f) >= 5 && anyOut(f, /^bye\s*$/m),
      fail: [
        { if: (f) => !web(f) && deleteSeconds(f) === 0, say: bi('Под удалён, но время удаления не видно. Создайте под снова и удалите его через `time`.', 'The pod is deleted, but the deletion time is not visible. Create the pod again and delete it through `time`.') },
        { if: (f) => !web(f) && !anyOut(f, /^bye\s*$/m), say: bi('Строка `bye` не попала в вывод. Создайте под снова и до удаления запустите `kubectl logs -f web -c shipper &`.', 'The line `bye` did not show up in the output. Create the pod again and start `kubectl logs -f web -c shipper &` before deleting it.') },
      ],
    },
    explain: bi(
      'На настоящем узле удаление заняло бы около шести секунд: пять уходит на хук preStop, остальное на TERM приложению и спутнику. На узле в браузере к этому прибавляется время самого `kubectl`, и выходит десять–двадцать секунд. Спутник остановился после приложения и успел показать его последнюю строку `bye`.',
      'On a real node the deletion would take about six seconds: five go to the preStop hook, the rest to TERM for the application and the sidecar. On the node in the browser the time of `kubectl` itself comes on top, ten to twenty seconds in all. The sidecar stopped after the application and managed to show its last line, `bye`.',
    ),
  },
];

export const ORDER_LAB = kubeLab({
  id: 'pod-order',
  machines: [nodeMachine(bi('узел node-1 с управляющим слоем', 'node node-1 with the control plane'), API_SETUP)],
  probes: [podsProbe],
  tasks: ORDER_TASKS,
});

export const ORDER_MANIFESTS = { WEB };
