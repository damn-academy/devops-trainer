// The exam of module 2 «От контейнера к поду: kubelet и жизнь пода»
// (design/10 §4.1 and §6.1): tasks on a real lab-kube node in this tab
// (Exam.inTab with the widget linux.lab, which reports the facts of the
// machine to the exam page). The setup connects the control plane and runs
// `lab-pods exam` (scripts/lab-kube/lab-pods), which leaves the node the way
// a failed night rollout left it.
//
// Every task has variants (pools), so a retake after 24 hours gets other
// ones. The page draws the variant from its seed and does not tell the
// machine, so the scene plants every variant at once, each on its own object:
//   static   the static pods metrics (an invalid object name), exporter
//            (`containers` at the indent of `spec`) and collector (an editor's
//            backup with the same pod name left in the manifest directory);
//   config   the pods shop (a ConfigMap volume without the ConfigMap), cart
//            (a Secret volume without the Secret) and checkout (the ConfigMap
//            exists but lacks the key the volume asks for in `items`): each
//            stays ContainerCreating, and its events repeat FailedMount;
//   stop     the pod gateway, a one-second preStop pause and a 60-second grace
//            period, with two different targets;
//   debug    the pod agent from an image without a shell; its UPSTREAM comes
//            from the ConfigMap agent-config, which the scene changes after
//            the start, so only the process's own environment holds the
//            address it uses, different on every attempt;
//   beyond   two fields of the container spec the course did not show, about
//            the termination message of gateway.
//
// The reference solution runs on a real node (tests/deep-sol-m02.ts, lab id
// `exam.m02`, every variant).

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamExplain, ExamTask, Facts } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { tag, tags } from '../lab';
import { API_SETUP, criProbe, ctrSpec, kubeLab, NODE, nodeMachine, podNamed, podsProbe, ready, readySandbox, restarts, runningCtr, type DeepGoal } from './node';

const M = '/etc/kubernetes/manifests';
const answerProbe: LabProbe = { id: 'answer', on: NODE, cmd: 'sed "s/^/@answer /" /root/exam/answer.txt 2>/dev/null; true' };
/**
 * The address the agent's process really uses, read from its environment on
 * the node, and the address now in the ConfigMap.
 */
const agentEnvProbe: LabProbe = {
  id: 'agentenv',
  on: NODE,
  cmd: [
    'c=$(crictl ps -q --state running --label io.kubernetes.pod.name=agent --label io.kubernetes.container.name=agent 2>/dev/null | head -n 1)',
    'p=$([ -n "$c" ] && crictl inspect -o go-template --template \'{{.info.pid}}\' "$c" 2>/dev/null)',
    '[ -n "$p" ] && tr \'\\0\' \'\\n\' < /proc/$p/environ | sed -n \'s/^UPSTREAM=/@env /p\'',
    'echo "@cm $(kubectl get configmap agent-config -o jsonpath=\'{.data.UPSTREAM}\' 2>/dev/null)"',
    'true',
  ].join('; '),
};
/** Static pod files that name the pod `collector`. */
const collectorProbe: LabProbe = { id: 'collector', on: NODE, cmd: `grep -l '^  name: collector$' ${M}/* 2>/dev/null | sed 's/^/@file /'; true` };
const PROBES: LabProbe[] = [criProbe, podsProbe, answerProbe, agentEnvProbe, collectorProbe];

/** The address the agent's process was started with, and the one now in its ConfigMap. */
const upstreamOf = (f: Facts): string => tag(f, 'agentenv', 'env');
const configured = (f: Facts): string => tag(f, 'agentenv', 'cm');
/** Everything written to the answer file, one line after another. */
const answer = (f: Facts) => tags(f, 'answer', 'answer').join('\n');
/** The agent is the pod the scene started: never restarted, with a debugging container added. */
const agentDebugged = (f: Facts) => {
  const p = podNamed(f, 'agent');
  return !!p && restarts(p, 'agent') === 0 && (p.spec?.ephemeralContainers ?? []).length > 0;
};
const agentTouched = {
  if: (f: Facts) => { const p = podNamed(f, 'agent'); return !p || restarts(p, 'agent') > 0 || (!!upstreamOf(f) && upstreamOf(f) === configured(f)); },
  say: bi('Под `agent` перезапущен или создан заново, а по условию его трогать нельзя. Чтобы начать заново, перезапустите машину кнопкой «Сбросить».', 'The pod `agent` was restarted or created again, and the task says not to touch it. To start over, restart the machine with the Reset button.'),
};

/** A static pod runs on the node: its sandbox is ready and its container runs. */
const staticRuns = (f: Facts, name: string) => !!readySandbox(f, `${name}-node-1`) && !!runningCtr(f, `${name}-node-1`, name);
/** A pod runs and is ready. */
const podReady = (f: Facts, name: string) => { const p = podNamed(f, name); return !!p && ready(p, name) && !!p.status?.containerStatuses?.[0]?.state?.running; };
const noPod = (name: string, file: string) => ({ if: (f: Facts) => !podNamed(f, name), say: bi(`Пода \`${name}\` сейчас нет: создайте его из \`${file}\`.`, `There is no pod \`${name}\` right now: create it from \`${file}\`.`) });

const configGoal = (id: string, ru: string, en: string): DeepGoal => ({
  id,
  prompt: bi(
    `Добейтесь, чтобы под \`${id}\` работал, был готов принимать запросы и больше не перезапускался. ${ru} Описание пода в \`/root/exam/${id}.yaml\` верное, и менять его не нужно.`,
    `Get the pod \`${id}\` running, ready to take requests and no longer restarting. ${en} The pod spec in \`/root/exam/${id}.yaml\` is right and needs no change.`,
  ),
  concepts: ['deep.configmap', 'deep.secret', 'deep.events'],
  reads: ['pods'],
  check: { when: (f) => podReady(f, id), fail: [noPod(id, `/root/exam/${id}.yaml`)] },
});

const sleepOf = (cmd: string[]): number => Number(/sleep\s+(\d+)/.exec(cmd.join(' '))?.[1] ?? 0);
const stopGoal = (id: string, pause: number, limit: number): DeepGoal => ({
  id,
  prompt: bi(
    `Добейтесь, чтобы под \`gateway\` из \`/root/exam/gateway.yaml\` работал и при удалении выжидал не меньше ${pause} секунд до сигнала TERM, чтобы балансировщик успел убрать его из списка, а весь под останавливался не дольше чем за ${limit} секунд.`,
    `Get the pod \`gateway\` from \`/root/exam/gateway.yaml\` running so that on deletion it waits at least ${pause} seconds before the TERM signal, giving the load balancer time to drop it, and the whole pod stops within ${limit} seconds.`,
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
      noPod('gateway', '/root/exam/gateway.yaml'),
      { if: (f) => sleepOf(ctrSpec(podNamed(f, 'gateway'), 'gateway')?.lifecycle?.preStop?.exec?.command ?? []) < pause, say: bi(`Пауза в хуке preStop короче ${pause} секунд.`, `The preStop pause is shorter than ${pause} seconds.`) },
    ],
  },
});

const NO_SHELL = bi(
  'В образе нет оболочки, а под нельзя перезапускать и пересоздавать. Работайте так, как работали бы с узлом, на который у вас нет входа: через `kubectl`.',
  'The image has no shell, and the pod must not be restarted or recreated. Work as you would with a node you cannot log in to: through `kubectl`.',
);

export const EXAM_GOALS: DeepGoal[] = [
  {
    id: 'metrics',
    prompt: bi(
      'Добейтесь, чтобы статический под `metrics` из файла `/root/exam/metrics.yaml` работал на узле. Kubelet этот файл не принял: найдите ошибку, исправьте её и положите файл туда, откуда kubelet читает статические поды.',
      'Get the static pod `metrics` from `/root/exam/metrics.yaml` running on the node. The kubelet rejected this file: find the mistake, fix it and put the file where the kubelet reads static pods from.',
    ),
    concepts: ['deep.static-pod'],
    reads: ['cri'],
    check: { when: (f) => staticRuns(f, 'metrics') },
  },
  {
    id: 'exporter',
    prompt: bi(
      'Добейтесь, чтобы статический под `exporter` из файла `/root/exam/exporter.yaml` работал на узле. Файл уже лежит в каталоге статических подов, но kubelet его не принял: найдите ошибку и исправьте её.',
      'Get the static pod `exporter` from `/root/exam/exporter.yaml` running on the node. The file is already in the static pod directory, but the kubelet rejected it: find the mistake and fix it.',
    ),
    concepts: ['deep.static-pod', 'deep.manifest'],
    reads: ['cri'],
    check: { when: (f) => staticRuns(f, 'exporter') },
  },
  {
    id: 'collector',
    prompt: bi(
      'Добейтесь, чтобы статический под `collector` работал на узле по описанию из `/root/exam/collector.yaml`. Этот файл уже лежит в каталоге статических подов, но под так и не запустился.',
      'Get the static pod `collector` running on the node as `/root/exam/collector.yaml` describes it. That file is already in the static pod directory, but the pod never started.',
    ),
    concepts: ['deep.static-pod', 'deep.mirror-pod'],
    reads: ['cri', 'collector'],
    check: { when: (f) => staticRuns(f, 'collector') && tags(f, 'collector', 'file').length === 1 },
  },
  configGoal('shop', 'Под создали ночью при выкладке, но он так и не запустился.', 'The pod was created during the night rollout, but it never started.'),
  configGoal('cart', 'Под создали ночью при выкладке, но он так и не запустился.', 'The pod was created during the night rollout, but it never started.'),
  configGoal('checkout', 'Под создали ночью при выкладке, но он так и не запустился, хотя нужный ему ConfigMap `checkout-config` на месте.', 'The pod was created during the night rollout, but it never started, although the ConfigMap `checkout-config` it needs is in place.'),
  stopGoal('stop-3', 3, 15),
  stopGoal('stop-5', 5, 20),
  {
    id: 'upstream',
    prompt: bi(
      `Агент ходит на старый адрес, хотя в ConfigMap \`agent-config\` адрес уже исправили. Запишите в файл \`/root/exam/answer.txt\` адрес, который сейчас хранится в переменной \`UPSTREAM\` процесса в поде \`agent\`. ${NO_SHELL.ru}`,
      `The agent talks to the old address, although the address in the ConfigMap \`agent-config\` has already been fixed. Write into \`/root/exam/answer.txt\` the address that the \`UPSTREAM\` variable of the process in the pod \`agent\` holds now. ${NO_SHELL.en}`,
    ),
    concepts: ['deep.ephemeral', 'deep.configmap'],
    reads: ['pods', 'answer', 'agentenv'],
    check: {
      when: (f) => {
        const env = upstreamOf(f);
        const cm = configured(f);
        return agentDebugged(f) && !!env && !!cm && env !== cm && answer(f).includes(env) && !answer(f).includes(cm);
      },
      fail: [agentTouched],
    },
  },
  {
    id: 'openfile',
    prompt: bi(
      `Запишите в файл \`/root/exam/answer.txt\` полный путь файла, который процесс в поде \`agent\` держит открытым в каталоге \`/var/run\`. ${NO_SHELL.ru}`,
      `Write into \`/root/exam/answer.txt\` the full path of the file that the process in the pod \`agent\` holds open under \`/var/run\`. ${NO_SHELL.en}`,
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
  {
    id: 'termpath',
    prompt: bi(
      'Когда шлюз не может открыть порт для входящих соединений, приложение `gateway` записывает причину в файл `/tmp/gateway.err` и завершается с ошибкой. Добейтесь, чтобы этот текст попадал в `kubectl describe pod gateway`, в поле сообщения о завершении. В курсе этого не было: найдите в документации Kubernetes нужное поле описания контейнера и задайте его.',
      'When the gateway cannot open its port for incoming connections, the `gateway` application writes the reason to `/tmp/gateway.err` and exits with an error. Make this text show up in `kubectl describe pod gateway`, in the termination message field. The course did not show this: find the right field of the container spec in the Kubernetes documentation and set it.',
    ),
    concepts: ['deep.container-state'],
    reads: ['pods'],
    check: { when: (f) => ctrSpec(podNamed(f, 'gateway'), 'gateway')?.terminationMessagePath === '/tmp/gateway.err' },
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
const task = (id: string, weight: number, extra: Partial<ExamTask>) => real(id, weight, goal(id).prompt, [id], extra);

const TASKS: ExamTask[] = [
  ...['metrics', 'exporter', 'collector'].map((id) => task(id, 30, { critical: true, pool: 'static' })),
  ...['shop', 'cart', 'checkout'].map((id) => task(id, 25, { critical: true, pool: 'config' })),
  ...['stop-3', 'stop-5'].map((id) => task(id, 20, { pool: 'stop' })),
  ...['upstream', 'openfile'].map((id) => task(id, 15, { pool: 'debug' })),
  ...['termlog', 'termpath'].map((id) => task(id, 10, { beyond: true, pool: 'beyond' })),
];

/**
 * The oral questions, two pools of two: the exam asks one question of each
 * pool, drawn by the attempt's seed like the tasks (pickExplain).
 */
const EXPLAIN: ExamExplain[] = [
  {
    id: 'e1',
    pool: 'static',
    prompt: bi(
      'Руководитель спрашивает: «API-сервер перезапускается, а под etcd на узле продолжает работать. Кто его запустил, почему его нельзя удалить через `kubectl delete pod` и где посмотреть на него, пока API нет?»',
      'The team lead asks: “The API server is restarting, but the etcd pod on the node keeps running. Who started it, why can it not be deleted with `kubectl delete pod`, and where can we look at it while the API is gone?”',
    ),
    keyPoints: [
      bi('это статический под: kubelet запустил его по файлу из каталога манифестов, без API-сервера', 'it is a static pod: the kubelet started it from a file in the manifest directory, without the API server'),
      bi('в API kubelet публикует только его зеркальный под; удалённый зеркальный под kubelet создаёт снова, а сам под работает, пока его файл на месте', 'the kubelet publishes only its mirror pod to the API; the kubelet creates a deleted mirror pod again, and the pod itself runs as long as its file is in place'),
      bi('остановить такой под можно, только убрав его файл из каталога манифестов', 'the only way to stop such a pod is to remove its file from the manifest directory'),
      bi('пока API нет, под видно на узле через `crictl pods` и `crictl ps`, а его журнал — через `crictl logs`', 'while the API is gone, the pod shows up on the node in `crictl pods` and `crictl ps`, and its log in `crictl logs`'),
    ],
  },
  {
    id: 'e1b',
    pool: 'static',
    prompt: bi(
      'Коллега поменял образ статического пода командой `kubectl edit pod etcd-node-1`, но под на узле остался прежним. Почему, и как поменять такой под?',
      'A colleague changed the image of a static pod with `kubectl edit pod etcd-node-1`, but the pod on the node stayed as it was. Why, and how do you change such a pod?',
    ),
    keyPoints: [
      bi('в API лежит только зеркальный под: kubelet публикует его, но запускает под не по нему', 'the API holds only the mirror pod: the kubelet publishes it, but does not run the pod from it'),
      bi('kubelet берёт описание статического пода только из файла в каталоге манифестов', 'the kubelet takes the static pod spec only from the file in the manifest directory'),
      bi('менять нужно файл: kubelet заметит изменение и создаст под заново, с новой песочницей', 'you change the file: the kubelet notices the change and creates the pod again, with a new sandbox'),
    ],
  },
  {
    id: 'e2',
    pool: 'stop',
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
  {
    id: 'e2b',
    pool: 'stop',
    prompt: bi(
      '«Приложение берёт адрес сервера из ConfigMap через переменную окружения. ConfigMap исправили, а приложение ходит по старому адресу. Почему, и что изменилось бы, если бы адрес лежал в файле из тома?»',
      '“The application takes the server address from a ConfigMap through an environment variable. The ConfigMap was fixed, but the application still uses the old address. Why, and what would change if the address were in a file from a volume?”',
    ),
    keyPoints: [
      bi('kubelet подставляет значение в переменную окружения один раз, при создании контейнера, и процесс его больше не получает', 'the kubelet puts the value into the environment variable once, when it creates the container, and the process never gets it again'),
      bi('чтобы процесс получил новый адрес из переменной, под создают заново', 'for the process to get the new address from the variable, the pod is created again'),
      bi('файл из тома kubelet обновляет сам, с задержкой до минуты-двух, но приложение должно перечитать файл', 'the kubelet updates a file from a volume itself, with a delay of up to a minute or two, but the application has to read the file again'),
    ],
  },
];

export const M02_EXAM: Exam = {
  id: 'deep.exam.m02',
  block: 'deep',
  title: bi('Экзамен модуля 2: узел после неудачной выкладки', 'Module 2 exam: a node after a failed rollout'),
  intro: bi(
    'Пять задач на настоящем узле Kubernetes в этой вкладке. Засчитывается состояние узла: поды, их описания и файл с ответом, а не набранные команды. Подсказок нет, но открыта документация: `kubectl explain`, справка команд `--help` и сайт kubernetes.io, а ещё журналы самого узла. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Пересдача открывается через сутки, и в ней будет другой вариант.',
    'Five tasks on a real Kubernetes node in this tab. What counts is the state of the node: the pods, their specs and the answer file, not the commands you typed. There are no hints, but the documentation is open: `kubectl explain`, the commands’ `--help` and the kubernetes.io site, and the node’s own logs as well. The exam passes with 70 points of 100 and both required tasks solved. A retake opens after a day, and it has another variant.',
  ),
  story: bi(
    'Ночью на узел `node-1` выкатили новую версию, и к утру несколько сервисов не работают. Дежурный успел только сложить описания подов в каталог `/root/exam` и уйти спать. Статические поды с метриками так и не запустились, поды магазина не запускаются, шлюз при каждой выкладке обрывает запросы, а агент ходит не на тот сервер, хотя адрес в его настройках уже исправили, и в его образе нет даже оболочки.',
    'At night a new version was rolled out to the node `node-1`, and by morning several services are down. The on-call engineer only managed to put the pod specs into `/root/exam` and went to sleep. The static metrics pods never started, the shop’s pods do not start, the gateway drops requests on every rollout, and the agent talks to the wrong server although its settings already hold the right address, and its image does not even have a shell.',
  ),
  minutes: 40,
  pass: 0.7,
  allowedDocs: ['kubectl-explain', 'help', 'kubernetes.io'],
  tasks: TASKS,
  explain: EXPLAIN,
  inTab: { widget: 'linux.lab', props: { ...EXAM_LAB, mode: 'exam', examId: 'deep.exam.m02', rows: 22 } },
};
