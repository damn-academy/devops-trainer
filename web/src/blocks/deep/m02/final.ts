// The end of module 2 (design/10 §4.1): the module quiz (four tasks of four
// types, three of them application tasks) and the module exam on a real node
// (critical tasks and a pass threshold; the documentation stays open).
// The exam scene is `lab-pods exam` (scripts/lab-kube/lab-pods).

import { bi } from '../../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../../core/types';
import type { RealLabProps } from '../../../linux/reallab/spec';
import { tag } from '../../../training/lab';
import { M, src } from '../sources';
import { mcq, options } from '../shared';
import { API_SETUP, criProbe, nodeMachine, podNamed, podsProbe, readySandbox, ready, restarts, runningCtr } from './lab';

// ── the module quiz ──────────────────────────────────────────────────────

export const M02_FINAL_QUIZ: QuizItem[] = [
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
      'На узле нет API-сервера. Какой командой посмотреть все контейнеры, включая завершившиеся, вместе с номером их запуска?',
      'The node has no API server. Which command shows all containers, the exited ones included, with their run number?',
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
      'Четыре пода не работают. Сопоставьте, что показывает `kubectl get pods`, с тем, где искать причину',
      'Four pods do not work. Match what `kubectl get pods` shows with where to look for the cause',
    ),
    pairs: [
      { id: 'pull', left: bi('`ImagePullBackOff`', '`ImagePullBackOff`'), right: bi('события пода: какой образ kubelet не смог скачать', 'the pod’s events: which image the kubelet could not pull') },
      { id: 'config', left: bi('`CreateContainerConfigError`', '`CreateContainerConfigError`'), right: bi('события пода: какого ConfigMap или Secret нет', 'the pod’s events: which ConfigMap or Secret is missing') },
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
      [bi('Остановятся, потому что под удалён из API.', 'They stop, because the pod is gone from the API.'), bi('В API лежит только отражение пода; kubelet запускает его по файлу и создаёт отражение заново.', 'The API holds only a mirror of the pod; the kubelet runs it from the file and creates the mirror again.')],
      [bi('Остановятся и запустятся заново с новой песочницей.', 'They stop and start again in a new sandbox.'), bi('Kubelet не трогает под, описанный файлом, пока файл на месте.', 'The kubelet does not touch a pod described by a file while the file is there.')],
    ),
    ['deep.static-pod'],
  ),
];

export const m02Quiz: Lesson = {
  id: 'deep.m02.quiz',
  block: 'deep',
  title: bi('Квиз модуля 2', 'Module 2 quiz'),
  summary: bi('Четыре задания по всему модулю: найти ошибку в описании пода, набрать команду, сопоставить признак неисправности с местом, где искать причину, и предсказать поведение статического пода.', 'Four tasks across the module: find the bug in a pod spec, type a command, match a symptom with where to look for its cause, and predict what a static pod does.'),
  introduces: [],
  uses: ['deep.sidecar', 'deep.crictl', 'deep.events', 'deep.crashloop', 'deep.readiness', 'deep.static-pod'],
  tier: 'core',
  minutes: 10,
  sources: src([M.lifecycle, M.sidecar, M.crictl], [M.ruLifecycle, M.sidecar, M.crictl]),
  sections: [{ id: 'quiz', kind: 'quiz', step: 'exit', items: M02_FINAL_QUIZ.map((q) => q.id) }],
};

// ── the module exam ──────────────────────────────────────────────────────

/** The agent's address in the exam scene: set by lab-pods exam, different between attempts. */
const upstreamOf = (p: any): string => ((p?.spec?.containers?.[0]?.env ?? []) as { name: string; value?: string }[]).find((e) => e.name === 'UPSTREAM')?.value ?? '';

const examProbe = {
  id: 'exam',
  on: 'node',
  cmd: ['cat /root/exam/answer.txt 2>/dev/null | sed "s/^/@answer /"', 'true'].join('\n'),
};

const exam = (f: Facts) => ({ shop: podNamed(f, 'shop'), gateway: podNamed(f, 'gateway'), agent: podNamed(f, 'agent') });

export const M02_EXAM_LAB: RealLabProps = {
  machines: [nodeMachine(bi('узел node-1 после неудачной выкладки', 'node node-1 after a failed rollout'), [...API_SETUP, 'lab-pods exam >/dev/null 2>&1; true'])],
  probes: [criProbe, podsProbe, examProbe],
  mode: 'exam',
  examId: 'deep.m02.exam',
  minutes: 40,
  pass: 0.7,
  watch: { metrics: ['probe:cri'], shop: ['probe:pods'], gateway: ['probe:pods'], agent: ['probe:pods', 'probe:exam'] },
  intro: bi(
    '### Узел после неудачной выкладки\n\nНа узле `node-1` после ночной выкладки не работают три вещи, а дежурный успел только оставить файлы в каталоге `/root/exam`. Документацию Kubernetes открывать можно. Задания, отмеченные красной рамкой, обязательны.',
    '### A node after a failed rollout\n\nAfter a night rollout three things on the node `node-1` are broken, and the on-call engineer only managed to leave files in `/root/exam`. You may open the Kubernetes documentation. The tasks with a red frame are mandatory.',
  ),
  tasks: [
    {
      id: 'metrics',
      weight: 30,
      critical: true,
      prompt: bi(
        'Статический под `metrics` из файла `/root/exam/metrics.yaml` работает на узле. Kubelet файл не принял: найдите ошибку, исправьте её и положите файл туда, откуда kubelet читает статические поды.',
        'The static pod `metrics` from `/root/exam/metrics.yaml` runs on the node. The kubelet did not accept the file: find the mistake, fix it and put the file where the kubelet reads static pods from.',
      ),
      check: { when: (f) => !!readySandbox(f, 'metrics-node-1') && !!runningCtr(f, 'metrics-node-1', 'metrics') },
    },
    {
      id: 'shop',
      weight: 30,
      critical: true,
      prompt: bi(
        'Под `shop` работает, готов и больше не перезапускается. Описание пода в `/root/exam/shop.yaml` верное, менять его не нужно.',
        'The pod `shop` runs, is ready and no longer restarts. The pod spec in `/root/exam/shop.yaml` is right and needs no change.',
      ),
      check: { when: (f) => { const p = exam(f).shop; return !!p && ready(p, 'shop') && p.status?.containerStatuses?.[0]?.state?.running && (p.status?.containerStatuses?.[0]?.restartCount ?? 0) < 20; } },
    },
    {
      id: 'gateway',
      weight: 20,
      prompt: bi(
        'Под `gateway` из `/root/exam/gateway.yaml` при удалении выдерживает паузу не меньше трёх секунд до сигнала TERM, а весь под останавливается не дольше чем за пятнадцать секунд. Под работает.',
        'On deletion the pod `gateway` from `/root/exam/gateway.yaml` pauses for at least three seconds before the TERM signal, and the whole pod stops within fifteen seconds. The pod is running.',
      ),
      check: {
        when: (f) => {
          const p = exam(f).gateway;
          const c = (p?.spec?.containers ?? []).find((x: any) => x.name === 'gateway');
          const sleep = Number(/sleep\s+(\d+)/.exec((c?.lifecycle?.preStop?.exec?.command ?? []).join(' '))?.[1] ?? 0);
          const grace = Number(p?.spec?.terminationGracePeriodSeconds ?? 30);
          return !!c && sleep >= 3 && grace <= 15 && grace > sleep && !!p.status?.containerStatuses?.[0]?.state?.running;
        },
      },
    },
    {
      id: 'agent',
      weight: 20,
      prompt: bi(
        'В файле `/root/exam/answer.txt` записано значение переменной `UPSTREAM` процесса в поде `agent`. В образе нет оболочки; под нельзя перезапускать и пересоздавать.',
        '`/root/exam/answer.txt` holds the value of the `UPSTREAM` variable of the process in the pod `agent`. The image has no shell; the pod must not be restarted or recreated.',
      ),
      check: {
        when: (f) => {
          const p = exam(f).agent;
          return !!p && restarts(p, 'agent') === 0 && (p.spec?.ephemeralContainers ?? []).length > 0 && !!upstreamOf(p) && tag(f, 'exam', 'answer').includes(upstreamOf(p));
        },
      },
    },
  ],
};

export const m02Exam: Lesson = {
  id: 'deep.m02.exam',
  block: 'deep',
  title: bi('Экзамен модуля 2: узел после неудачной выкладки', 'Module 2 exam: a node after a failed rollout'),
  summary: bi(
    'Сорок минут на настоящем узле: статический под, который kubelet не принял, падающий под, остановка без потерь и отладка образа без оболочки. Проходной балл 70, два задания обязательны.',
    'Forty minutes on a real node: a static pod the kubelet rejected, a crashing pod, a stop without losses and debugging an image without a shell. The pass mark is 70, and two tasks are mandatory.',
  ),
  introduces: [],
  uses: ['deep.static-pod', 'deep.crashloop', 'deep.configmap', 'deep.prestop', 'deep.grace-period', 'deep.ephemeral'],
  tier: 'core',
  minutes: 40,
  sources: src([M.staticPod, M.lifecycle, M.configMap, M.hooks, M.ephemeral], [M.ruStaticPod, M.ruLifecycle, M.ruConfigMap, M.hooks, M.ephemeral]),
  sections: [{ id: 'exam', kind: 'widget', step: 'practice', widget: 'linux.lab', props: M02_EXAM_LAB }],
};
