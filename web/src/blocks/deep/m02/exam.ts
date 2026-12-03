// The exam of module 2 «От контейнера к поду: kubelet и жизнь пода»
// (design/10 §4.1 and §6.1): tasks on a real lab-kube node in this tab
// (Exam.inTab with the widget linux.lab, which reports the facts of the
// machine to the exam page). The setup connects the control plane and runs
// `lab-pods exam` (scripts/lab-kube/lab-pods), which leaves the node the way
// a failed night rollout left it: a static pod file the kubelet rejected
// (`metadata.name: Metrics`), the pod `shop` waiting for a ConfigMap nobody
// created, the pod `gateway` with a one-second preStop pause and a 60-second
// grace period, and the pod `agent` from an image without a shell, its
// `UPSTREAM` address different on every attempt. Two tasks have two variants
// each (pools), so a retake after 24 hours gets another variant.
//
// The reference solution runs on a real node (tests/deep-sol-m02.ts, lab id
// `exam.m02`, both variants).

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { tags } from '../lab';
import { API_SETUP, criProbe, ctrSpec, kubeLab, NODE, nodeMachine, podNamed, podsProbe, ready, readySandbox, restarts, runningCtr, type DeepGoal } from './node';

const answerProbe: LabProbe = { id: 'answer', on: NODE, cmd: 'sed "s/^/@answer /" /root/exam/answer.txt 2>/dev/null; true' };
const PROBES: LabProbe[] = [criProbe, podsProbe, answerProbe];

/** The agent's address in the scene: set by `lab-pods exam`, different on every attempt. */
const upstreamOf = (p: any): string => ((ctrSpec(p, 'agent')?.env ?? []) as { name: string; value?: string }[]).find((e) => e.name === 'UPSTREAM')?.value ?? '';
/** Everything written to the answer file, one line after another. */
const answer = (f: Facts) => tags(f, 'answer', 'answer').join('\n');
/** The agent is the pod the scene started: never restarted, with a debugging container added. */
const agentDebugged = (f: Facts) => {
  const p = podNamed(f, 'agent');
  return !!p && restarts(p, 'agent') === 0 && (p.spec?.ephemeralContainers ?? []).length > 0;
};
const agentTouched = {
  if: (f: Facts) => { const p = podNamed(f, 'agent'); return !p || restarts(p, 'agent') > 0; },
  say: bi('Под `agent` перезапущен или удалён, а по условию его трогать нельзя. Чтобы начать заново, перезапустите машину кнопкой «Сбросить».', 'The pod `agent` was restarted or deleted, and the task says not to touch it. To start over, restart the machine with the Reset button.'),
};

const sleepOf = (cmd: string[]): number => Number(/sleep\s+(\d+)/.exec(cmd.join(' '))?.[1] ?? 0);
const stopGoal = (id: string, pause: number, limit: number): DeepGoal => ({
  id,
  prompt: bi(
    `При удалении под \`gateway\` из \`/root/exam/gateway.yaml\` должен выжидать не меньше ${pause} секунд до сигнала TERM, чтобы балансировщик успел убрать его из списка, а весь под должен останавливаться не дольше чем за ${limit} секунд. Под работает.`,
    `On deletion the pod \`gateway\` from \`/root/exam/gateway.yaml\` must wait at least ${pause} seconds before the TERM signal, so that the load balancer has time to drop it, and the whole pod must stop within ${limit} seconds. The pod is running.`,
  ),
  concepts: ['deep.prestop', 'deep.grace-period'],
  reads: ['pods'],
  check: {
    when: (f) => {
      const p = podNamed(f, 'gateway');
      const c = ctrSpec(p, 'gateway');
      const hook = sleepOf(c?.lifecycle?.preStop?.exec?.command ?? []);
      const grace = Number(p?.spec?.terminationGracePeriodSeconds ?? 30);
      return !!c && hook >= pause && grace <= limit && grace > hook && ready(p, 'gateway');
    },
    fail: [
      { if: (f) => !podNamed(f, 'gateway'), say: bi('Пода `gateway` сейчас нет: создайте его из исправленного файла.', 'There is no pod `gateway` right now: create it from the fixed file.') },
      { if: (f) => sleepOf(ctrSpec(podNamed(f, 'gateway'), 'gateway')?.lifecycle?.preStop?.exec?.command ?? []) < pause, say: bi(`Пауза в хуке preStop короче ${pause} секунд.`, `The preStop pause is shorter than ${pause} seconds.`) },
    ],
  },
});

export const EXAM_GOALS: DeepGoal[] = [
  {
    id: 'metrics',
    prompt: bi(
      'Статический под `metrics` из файла `/root/exam/metrics.yaml` работает на узле. Kubelet этот файл не принял: найдите ошибку, исправьте её и положите файл туда, откуда kubelet читает статические поды.',
      'The static pod `metrics` from `/root/exam/metrics.yaml` runs on the node. The kubelet rejected this file: find the mistake, fix it and put the file where the kubelet reads static pods from.',
    ),
    concepts: ['deep.static-pod'],
    reads: ['cri'],
    check: { when: (f) => !!readySandbox(f, 'metrics-node-1') && !!runningCtr(f, 'metrics-node-1', 'metrics') },
  },
  {
    id: 'shop',
    prompt: bi(
      'Под `shop` работает, готов принимать запросы и больше не перезапускается. Описание пода в `/root/exam/shop.yaml` верное, и менять его не нужно.',
      'The pod `shop` runs, is ready to take requests and no longer restarts. The pod spec in `/root/exam/shop.yaml` is right and needs no change.',
    ),
    concepts: ['deep.configmap', 'deep.events'],
    reads: ['pods'],
    check: {
      when: (f) => { const p = podNamed(f, 'shop'); return !!p && ready(p, 'shop') && !!p.status?.containerStatuses?.[0]?.state?.running; },
      fail: [{ if: (f) => !podNamed(f, 'shop'), say: bi('Пода `shop` сейчас нет: создайте его из `/root/exam/shop.yaml`.', 'There is no pod `shop` right now: create it from `/root/exam/shop.yaml`.') }],
    },
  },
  stopGoal('stop-3', 3, 15),
  stopGoal('stop-5', 5, 20),
  {
    id: 'upstream',
    prompt: bi(
      'Запишите в файл `/root/exam/answer.txt` значение переменной `UPSTREAM` процесса в поде `agent`. В образе нет оболочки, а под нельзя перезапускать и пересоздавать.',
      'Write into `/root/exam/answer.txt` the value of the `UPSTREAM` variable of the process in the pod `agent`. The image has no shell, and the pod must not be restarted or recreated.',
    ),
    concepts: ['deep.ephemeral'],
    reads: ['pods', 'answer'],
    check: { when: (f) => agentDebugged(f) && !!upstreamOf(podNamed(f, 'agent')) && answer(f).includes(upstreamOf(podNamed(f, 'agent'))), fail: [agentTouched] },
  },
  {
    id: 'openfile',
    prompt: bi(
      'Запишите в файл `/root/exam/answer.txt` полный путь файла, который процесс в поде `agent` держит открытым в каталоге `/var/run`. В образе нет оболочки, а под нельзя перезапускать и пересоздавать.',
      'Write into `/root/exam/answer.txt` the full path of the file that the process in the pod `agent` holds open under `/var/run`. The image has no shell, and the pod must not be restarted or recreated.',
    ),
    concepts: ['deep.ephemeral'],
    reads: ['pods', 'answer'],
    check: { when: (f) => agentDebugged(f) && answer(f).includes('/var/run/agent.lock'), fail: [agentTouched] },
  },
  {
    id: 'termlog',
    prompt: bi(
      'Когда контейнер `gateway` завершается с ошибкой, дежурный хочет видеть в `kubectl describe pod gateway`, в поле сообщения о завершении, последние строки его журнала, даже если приложение само ничего туда не записало. В курсе этого не было: найдите в документации Kubernetes нужное поле описания контейнера и задайте его.',
      'When the `gateway` container fails, the on-call engineer wants to see the last lines of its log in `kubectl describe pod gateway`, in the termination message field, even if the application wrote nothing there itself. The course did not show this: find the right field of the container spec in the Kubernetes documentation and set it.',
    ),
    concepts: ['deep.container-state'],
    reads: ['pods'],
    check: { when: (f) => ctrSpec(podNamed(f, 'gateway'), 'gateway')?.terminationMessagePolicy === 'FallbackToLogsOnError' },
  },
];

/** The machine of the exam, also used by the reference solution. */
export const EXAM_LAB = kubeLab({
  id: 'exam.m02',
  machines: [nodeMachine(bi('узел node-1 после неудачной выкладки', 'node node-1 after a failed rollout'), [...API_SETUP, 'lab-pods exam >/dev/null 2>&1; true'])],
  probes: PROBES,
  tasks: EXAM_GOALS,
});

const goal = (id: string) => EXAM_GOALS.find((g) => g.id === id)!;
const real = (id: string, weight: number, prompt: Bi, goals: string[], extra: Partial<ExamTask> = {}): ExamTask =>
  ({ id, weight, kind: 'real', real: { prompt, concepts: goals.flatMap((g) => goal(g).concepts ?? []), goals: goals.map((g) => ({ id: g, label: goal(g).prompt, on: NODE, check: goal(g).check })) }, ...extra }) as ExamTask;

const TASKS: ExamTask[] = [
  real('metrics', 30, goal('metrics').prompt, ['metrics'], { critical: true }),
  real('shop', 25, goal('shop').prompt, ['shop'], { critical: true }),
  real('stop-3', 20, goal('stop-3').prompt, ['stop-3'], { pool: 'stop' }),
  real('stop-5', 20, goal('stop-5').prompt, ['stop-5'], { pool: 'stop' }),
  real('upstream', 15, goal('upstream').prompt, ['upstream'], { pool: 'debug' }),
  real('openfile', 15, goal('openfile').prompt, ['openfile'], { pool: 'debug' }),
  real('termlog', 10, goal('termlog').prompt, ['termlog'], { beyond: true }),
];

export const M02_EXAM: Exam = {
  id: 'deep.exam.m02',
  block: 'deep',
  title: bi('Экзамен модуля 2: узел после неудачной выкладки', 'Module 2 exam: a node after a failed rollout'),
  intro: bi(
    'Пять задач на настоящем узле Kubernetes в этой вкладке. Засчитывается состояние узла: поды, их описания и файл с ответом, а не набранные команды. Подсказок нет, справка машины открыта: `man`, `--help`, `kubectl explain` и журналы самого узла.',
    'Five tasks on a real Kubernetes node in this tab. What counts is the state of the node: the pods, their specs and the answer file, not the commands you typed. There are no hints, and the machine’s documentation is open: `man`, `--help`, `kubectl explain` and the node’s own logs.',
  ),
  story: bi(
    'Ночью на узел `node-1` выкатили новую версию, и к утру четыре сервиса не работают. Дежурный успел только сложить описания подов в каталог `/root/exam` и уйти спать. Статический под с метриками так и не запустился, магазин не поднимается, шлюз при каждой выкладке обрывает запросы, а агент ходит не на тот сервер, и в его образе нет даже оболочки.',
    'At night a new version was rolled out to the node `node-1`, and by morning four services are down. The on-call engineer only managed to put the pod specs into `/root/exam` and went to sleep. The static metrics pod never started, the shop does not come up, the gateway drops requests on every rollout, and the agent talks to the wrong server, and its image does not even have a shell.',
  ),
  minutes: 40,
  pass: 0.7,
  allowedDocs: ['man', 'help'],
  tasks: TASKS,
  explain: [
    {
      id: 'e1',
      prompt: bi(
        'Руководитель спрашивает: «API-сервер лежит, а под etcd на этом узле работает. Кто его запустил и почему его не видно в `kubectl get pods`?»',
        'The team lead asks: “The API server is down, but the etcd pod on this node is running. Who started it, and why is it not in `kubectl get pods`?”',
      ),
      keyPoints: [
        bi('это статический под: kubelet запустил его по файлу из каталога манифестов, без API-сервера', 'it is a static pod: the kubelet started it from a file in the manifest directory, without the API server'),
        bi('в API kubelet публикует только его отражение, и пока API-сервер лежит, отражения не видно', 'the kubelet publishes only a mirror of it to the API, and while the API server is down the mirror is not visible'),
        bi('на узле под видно через `crictl pods` и `crictl ps`', 'on the node the pod shows up in `crictl pods` and `crictl ps`'),
      ],
    },
    {
      id: 'e2',
      prompt: bi(
        '«При каждой выкладке шлюз обрывает часть запросов. Что происходит с подом между командой удаления и его исчезновением, и как сделать, чтобы запросы не терялись?»',
        '“On every rollout the gateway drops some requests. What happens to the pod between the delete command and its disappearance, and how do we keep requests from being lost?”',
      ),
      keyPoints: [
        bi('kubelet выполняет хук preStop, потом посылает TERM, а по истечении срока остановки — KILL', 'the kubelet runs the preStop hook, then sends TERM, and when the grace period runs out, KILL'),
        bi('пауза в preStop даёт балансировщику время убрать под из списка до того, как приложение начнёт завершаться', 'a pause in preStop gives the load balancer time to drop the pod before the application starts to exit'),
        bi('срок остановки один на хук и обработку TERM, поэтому он должен быть больше паузы', 'the grace period covers both the hook and the TERM handling, so it must be longer than the pause'),
      ],
    },
  ],
  inTab: { widget: 'linux.lab', props: { ...EXAM_LAB, mode: 'exam', examId: 'deep.exam.m02', rows: 22 } },
};
