// The last lesson of module 2: the module quiz (design/10 §4.1: 4–6 items,
// 5–10 minutes, at least two types, an application item) and the way to the
// module exam deep.exam.m02 (./exam.ts). The items mix the lessons, so that
// the quiz asks how the parts of a pod fit together rather than repeating
// one lesson's quiz.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { M, src } from './sources';
import { mcq, options } from './shared';

// ── the module quiz ──────────────────────────────────────────────────────

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m02-final-sidecar',
    kind: 'bugfind',
    prompt: bi(
      'Спутник `shipper` должен запускаться раньше приложения и останавливаться после него, но при удалении пода последние строки журнала теряются. В какой строке ошибка?',
      'The `shipper` sidecar should start before the application and stop after it, but when the pod is deleted the last log lines are lost. Which line has the bug?',
    ),
    lang: 'yaml',
    code: [
      'spec:',
      '  initContainers:',
      '  - name: migrate',
      '    image: busybox:1.37',
      '  containers:',
      '  - name: shipper',
      '    image: busybox:1.37',
      '  - name: app',
      '    image: busybox:1.37',
      '  terminationGracePeriodSeconds: 20',
    ].join('\n'),
    bug: [6],
    why: {
      6: bi(
        'Спутник записан в списке `containers`, поэтому он получает TERM одновременно с приложением. Встроенный спутник записывают в `initContainers` с `restartPolicy: Always`.',
        'The sidecar is in the `containers` list, so it gets TERM together with the application. A native sidecar goes into `initContainers` with `restartPolicy: Always`.',
      ),
      3: bi('Init-контейнер `migrate` завершается до запуска приложения, и к остановке пода он отношения не имеет.', 'The init container `migrate` exits before the application starts and has nothing to do with stopping the pod.'),
      10: bi('Двадцати секунд хватает, если спутник останавливается после приложения.', 'Twenty seconds is enough if the sidecar stops after the application.'),
    },
    concepts: ['deep.sidecar'],
  },
  {
    id: 'deep.q.m02-final-crictl',
    kind: 'fill-command',
    prompt: bi(
      'На узле нет API-сервера. Какой командой посмотреть все контейнеры, включая завершившиеся, вместе с номером их попытки?',
      'The node has no API server. Which command shows all containers, the exited ones included, with their attempt number?',
    ),
    answers: ['crictl ps -a', 'crictl ps --all', 'sudo crictl ps -a'],
    misconceptions: [
      { match: 'crictl ps', why: bi('Без `-a` crictl показывает только работающие контейнеры.', 'Without `-a` crictl shows only running containers.') },
      { match: 'docker ps -a', why: bi('Docker на узле Kubernetes не участвует в запуске подов, а часто его там нет вовсе.', 'Docker takes no part in running pods on a Kubernetes node and is often not there at all.') },
      { match: 'kubectl get pods', why: bi('kubectl обращается к API-серверу, а его на узле нет.', 'kubectl talks to the API server, and the node has none.') },
    ],
    concepts: ['deep.crictl'],
  },
  {
    id: 'deep.q.m02-final-signs',
    kind: 'match',
    prompt: bi(
      'Пять подов не работают. Сопоставьте, что показывает `kubectl get pods`, с тем, где искать причину',
      'Five pods do not work. Match what `kubectl get pods` shows with where to look for the cause',
    ),
    pairs: [
      { id: 'pull', left: bi('`ImagePullBackOff`', '`ImagePullBackOff`'), right: bi('события пода: какой образ kubelet не скачал', 'the pod’s events: which image the kubelet could not pull') },
      { id: 'config', left: bi('`CreateContainerConfigError`', '`CreateContainerConfigError`'), right: bi('события пода: какого ConfigMap или Secret нет для переменной', 'the pod’s events: which ConfigMap or Secret is missing for a variable') },
      { id: 'mount', left: bi('`ContainerCreating` несколько минут', '`ContainerCreating` for minutes'), right: bi('события `FailedMount`: какого ConfigMap или Secret нет для тома', 'the `FailedMount` events: which ConfigMap or Secret is missing for a volume') },
      { id: 'crash', left: bi('`CrashLoopBackOff`', '`CrashLoopBackOff`'), right: bi('журнал прошлого запуска: `kubectl logs --previous`', 'the log of the previous run: `kubectl logs --previous`') },
      { id: 'ready', left: bi('`Running`, но `READY 0/1`', '`Running`, but `READY 0/1`'), right: bi('проверка готовности в описании пода и её события', 'the readiness probe in the pod spec and its events') },
    ],
    concepts: ['deep.events', 'deep.crashloop', 'deep.readiness'],
  },
  mcq(
    'deep.q.m02-final-mirror',
    bi(
      'Статический под `web-node-1` виден в `kubectl get pods`. Его удалили командой `kubectl delete pod web-node-1`. Что будет с контейнерами на узле?',
      'The static pod `web-node-1` shows up in `kubectl get pods`. It was deleted with `kubectl delete pod web-node-1`. What happens to the containers on the node?',
    ),
    options(
      bi('Продолжат работать, а под снова появится в списке.', 'They keep running, and the pod appears in the list again.'),
      [bi('Остановятся, потому что под удалён из API.', 'They stop, because the pod is gone from the API.'), bi('В API лежит только зеркальный под; kubelet запускает сам под по файлу и создаёт зеркальный под заново.', 'The API holds only the mirror pod; the kubelet runs the pod itself from the file and creates the mirror pod again.')],
      [bi('Остановятся и запустятся заново с новой песочницей.', 'They stop and start again in a new sandbox.'), bi('Kubelet не трогает под, описанный файлом, пока файл на месте.', 'The kubelet does not touch a pod described by a file while the file is there.')],
    ),
    ['deep.static-pod'],
  ),
];

export const final: Lesson = {
  id: 'deep.m02.final',
  block: 'deep',
  title: bi('Итоги модуля 2: проверка и экзамен', 'Module 2 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка по модулю повторяет, как kubelet, песочница пода и порядок её контейнеров складываются в жизнь пода, а экзамен показывает, умеете ли вы чинить поды на настоящем узле Kubernetes.',
    'The module quiz checks how the kubelet, the pod sandbox and the order of its containers add up to the life of a pod, and the exam checks that you can fix pods on a real Kubernetes node.',
  ),
  introduces: [],
  uses: ['deep.sidecar', 'deep.crictl', 'deep.events', 'deep.crashloop', 'deep.readiness', 'deep.static-pod'],
  tier: 'core',
  minutes: 10,
  sources: src([M.lifecycle, M.sidecar, M.crictl], [M.ruLifecycle, M.sidecar, M.crictl]),
  sections: [
    {
      id: 'intro',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Проверка ниже состоит из четырёх заданий и занимает около десяти минут. Она охватывает не отдельный урок, а то, как части пода работают вместе: где спутник должен стоять в описании пода, чем смотреть на узел без API-сервера, где искать причину по состоянию пода и что kubelet делает со статическим подом. После проверки идёт [экзамен модуля](#/exam/deep.exam.m02): он засчитан при 70 баллах из 100, а пересдать его с другим вариантом можно через сутки.',
        'The quiz below has four items and takes about ten minutes. It checks not a single lesson but how the parts of a pod work together: where a sidecar belongs in the pod spec, what to look at a node with when there is no API server, where to look for a cause by the pod’s status, and what the kubelet does with a static pod. After the quiz comes [the module exam](#/exam/deep.exam.m02): it passes with 70 points of 100, and a retake with another variant opens after a day.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На [экзамене модуля](#/exam/deep.exam.m02) вы приходите на узел `node-1` после неудачной ночной выкладки. Задачи решаются на настоящем узле Kubernetes в браузере: вернуть статический под, который kubelet не принял, запустить под, который ждёт недостающую настройку, исправить остановку пода и выяснить, что происходит в контейнере без оболочки. На экзамен отведено 40 минут; время не ограничивает работу, а только записывается в протокол. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Подсказок нет, открыты `kubectl explain`, справка команд и документация kubernetes.io, а пересдача с другим вариантом открывается через сутки.',
        'In [the module exam](#/exam/deep.exam.m02) you come to the node `node-1` after a failed night rollout. The tasks are solved on a real Kubernetes node in the browser: bring back a static pod the kubelet rejected, start a pod that waits for a missing setting, fix how a pod stops and find out what happens in a container without a shell. The exam takes 40 minutes, and the time only goes into the record. It passes with 70 points of 100 and both required tasks solved. There are no hints; `kubectl explain`, the commands’ help and the kubernetes.io documentation are open, and a retake with another variant opens after a day.',
      ),
    },
  ],
};
