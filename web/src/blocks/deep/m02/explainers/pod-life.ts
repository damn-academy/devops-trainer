// deep.pod-life — the life of one container on a time tape. The kubelet is a
// duty officer: it restarts the container by the pod's restartPolicy, waits
// longer and longer between restarts (10 s doubling to 300 s), runs the
// startup, liveness and readiness probes, and reports the pod phase and the
// container state. `podLife()` is the pure model the tests read; each frame
// is one moment the kubelet acts on, and the tape shows everything up to it.

import { bi, fmt, t as tr, type Bi } from '../../../../core/i18n';
import { el, rect, text, line, type Frame, type Params, type Scene } from '../../explainers/kit';

export type Phase = 'Pending' | 'Running' | 'Succeeded' | 'Failed';
export type CState = 'creating' | 'running' | 'backoff' | 'terminated';

/** A piece of the tape: what the container was doing from `from` to `to` (seconds). */
export interface Seg {
  from: number;
  to: number;
  state: CState;
  ready: boolean;
  label?: string;
}
export interface Dot {
  t: number;
  kind: 'startup' | 'liveness' | 'readiness';
  ok: boolean;
}
interface S {
  t: number;
  phase: Phase;
  segs: Seg[];
  dots: Dot[];
  restarts: number;
  delay: number;
  code: number | null;
}

export interface LifeParams {
  /** Seconds after start when the process exits by itself (0: never). */
  exitAfter: number;
  exitCode: number;
  /** Seconds the application needs before it answers. */
  startup: number;
  /** Seconds after start when the application hangs (0: never). */
  hangAfter: number;
  policy: 'Always' | 'OnFailure' | 'Never';
  startupProbe: boolean;
  liveness: boolean;
  readiness: boolean;
  /** Break: the liveness probe asks a database that is down. */
  dbDown: boolean;
}

export const PERIOD = 10;
export const THRESHOLD = 3;
export const STARTUP_THRESHOLD = 12;
export const HORIZON = 600;
export const backoffAfter = (crashes: number) => Math.min(300, 10 * 2 ** Math.max(0, crashes - 1));

export interface LifeEvent {
  t: number;
  id: string;
  caption: Bi;
  focus: string;
  stop?: Frame<S>['stop'];
}

/** The kubelet's view of one container over HORIZON seconds. */
export function podLife(p: LifeParams): { segs: Seg[]; dots: Dot[]; events: LifeEvent[]; phase: Phase; restarts: number; reason: string } {
  const segs: Seg[] = [];
  const dots: Dot[] = [];
  const events: LifeEvent[] = [];
  let t = 0;
  let crashes = 0;
  let restarts = 0;
  let phase: Phase = 'Pending';
  let reason = 'ContainerCreating';
  segs.push({ from: 0, to: 2, state: 'creating', ready: false });
  events.push({ t: 0, id: 'create', focus: 'state', caption: bi(
    'Kubelet получил описание пода. Он создаёт песочницу и контейнер, поэтому контейнер в состоянии Waiting с причиной ContainerCreating, а под в фазе Pending.',
    'The kubelet has received the pod spec. It creates the sandbox and the container, so the container is Waiting with the reason ContainerCreating, and the pod is Pending.') });
  t = 2;
  let runs = 0;
  while (t < HORIZON && runs < 8) {
    runs++;
    const start = t;
    phase = 'Running';
    reason = '';
    events.push({ t: start, id: `start-${runs}`, focus: 'state', caption: runs === 1
      ? bi('Процесс контейнера запущен, поэтому контейнер в состоянии Running, а под в фазе Running.', 'The container process has started: the state is Running, and the pod phase is Running.')
      : fmt(bi('Задержка вышла, и kubelet запускает контейнер в {n}-й раз в той же песочнице: адрес пода прежний.', 'The delay is over, and the kubelet starts the container for run {n} in the same sandbox: the pod address stays the same.'), { n: runs }) });
    // Walk the run second by second: probes every PERIOD seconds.
    let startedOk = !p.startupProbe;
    let fails = 0;
    let sFails = 0;
    let rOk = false;
    let end = 0;
    let code = 0;
    let why: 'exit' | 'liveness' | 'startup' | '' = '';
    let readyFrom = -1;
    const up = (x: number) => x - start >= p.startup && !(p.hangAfter && x - start >= p.hangAfter);
    for (let x = start + 1; x <= HORIZON; x++) {
      if (p.exitAfter && x - start >= p.exitAfter) { end = x; code = p.exitCode; why = 'exit'; break; }
      if ((x - start) % PERIOD !== 0) continue;
      if (!startedOk) {
        const ok = up(x);
        dots.push({ t: x, kind: 'startup', ok });
        if (ok) {
          startedOk = true;
          events.push({ t: x, id: `startup-ok-${runs}`, focus: 'probes', caption: bi('Проверка запуска прошла: приложение загрузилось. С этого момента kubelet выполняет проверки жизнеспособности и готовности.', 'The startup probe has passed: the application has loaded. From now on the kubelet runs the liveness and readiness probes.') });
        } else if (++sFails >= STARTUP_THRESHOLD) { end = x; code = 137; why = 'startup'; break; }
        continue;
      }
      if (p.liveness) {
        const ok = up(x) && !p.dbDown;
        dots.push({ t: x, kind: 'liveness', ok });
        fails = ok ? 0 : fails + 1;
        if (fails >= THRESHOLD) { end = x; code = 137; why = 'liveness'; break; }
      }
      if (p.readiness) {
        const ok = up(x);
        dots.push({ t: x, kind: 'readiness', ok });
        if (ok && !rOk) {
          rOk = true;
          readyFrom = x;
          events.push({ t: x, id: `ready-${runs}`, focus: 'ready', caption: bi('Проверка готовности прошла, и kubelet помечает контейнер и под готовыми: в колонке READY теперь 1/1.', 'The readiness probe has passed, and the kubelet marks the container and the pod ready: READY now shows 1/1.') });
        } else if (!ok && rOk) {
          rOk = false;
          events.push({ t: x, id: `unready-${runs}-${x}`, focus: 'ready', caption: bi('Проверка готовности не прошла, и kubelet снимает с пода готовность. Перезапускать контейнер из-за этого никто не станет.', 'The readiness probe has failed, and the kubelet takes the pod’s readiness away. Nobody restarts the container because of that.') });
        }
      } else if (readyFrom < 0 && startedOk) readyFrom = x;
    }
    const ranTo = end || HORIZON;
    if (readyFrom < 0 && !p.readiness && p.startup === 0 && !p.startupProbe) readyFrom = start;
    if (readyFrom >= 0 && readyFrom < ranTo) {
      segs.push({ from: start, to: readyFrom, state: 'running', ready: false });
      segs.push({ from: readyFrom, to: ranTo, state: 'running', ready: true });
    } else segs.push({ from: start, to: ranTo, state: 'running', ready: false });
    if (!end) break;
    t = end;
    crashes++;
    const reasonWord = code === 0 ? 'Completed' : 'Error';
    events.push({ t, id: `exit-${runs}`, focus: why === 'exit' ? 'state' : 'probes', caption: why === 'liveness'
      ? (p.dbDown
        ? bi('Проверка жизнеспособности не прошла третий раз подряд: она спрашивает базу данных, а база недоступна. Kubelet завершает здоровый процесс так же, как при остановке пода, и контейнер завершается с кодом 137.', 'The liveness probe has failed for the third time in a row: it asks the database, and the database is down. The kubelet stops a healthy process as when a pod is stopped, and the exit code is 137.')
        : bi('Проверка жизнеспособности не прошла третий раз подряд. Kubelet завершает контейнер так же, как при остановке пода: TERM, затем KILL. Контейнер завершается с кодом 137, а в событиях появляется запись Unhealthy.', 'The liveness probe has failed for the third time in a row. The kubelet stops the container as it does when a pod is stopped: TERM, then KILL. The exit code is 137, and there is an Unhealthy event.'))
      : why === 'startup'
        ? bi('Проверка запуска не прошла ни разу за отведённые две минуты, и kubelet перезапускает контейнер.', 'The startup probe has not passed once within its two minutes, and the kubelet restarts the container.')
        : fmt(bi('Процесс завершился сам с кодом {c}: состояние Terminated, причина {r}.', 'The process has exited by itself with code {c}: the state is Terminated, the reason is {r}.'), { c: code, r: reasonWord }) });
    const restart = p.policy === 'Always' || (p.policy === 'OnFailure' && code !== 0);
    if (!restart) {
      phase = code === 0 ? 'Succeeded' : 'Failed';
      reason = reasonWord;
      segs.push({ from: t, to: HORIZON, state: 'terminated', ready: false, label: `exit ${code}` });
      events.push({ t, id: 'final', focus: 'phase', caption: fmt(bi('Политика {pol} не велит перезапускать контейнер после кода {c}, поэтому контейнер остаётся в Terminated, а фаза пода становится {ph}.', 'The {pol} policy does not restart the container after code {c}, so the container stays Terminated, and the pod phase becomes {ph}.'), { pol: p.policy, c: code, ph: phase }) });
      return { segs, dots, events, phase, restarts, reason };
    }
    const d = backoffAfter(crashes);
    reason = 'CrashLoopBackOff';
    segs.push({ from: t, to: Math.min(HORIZON, t + d), state: 'backoff', ready: false, label: String(d) });
    events.push({ t: t + 0.5, id: `backoff-${runs}`, focus: 'delay', caption: crashes === 1
      ? fmt(bi('Политика {pol} велит перезапустить контейнер, но kubelet сначала выжидает {d} секунд. Контейнер в состоянии Waiting с причиной CrashLoopBackOff, а фаза пода остаётся Running.', 'The {pol} policy says to restart the container, but the kubelet first waits {d} seconds. The container is Waiting with the reason CrashLoopBackOff, and the pod phase stays Running.'), { pol: p.policy, d })
      : fmt(bi('Контейнер падает снова, и задержка удваивается: теперь {d} секунд. Дальше она дорастёт до пяти минут.', 'The container crashes again, and the delay doubles: {d} seconds now. It will grow up to five minutes.'), { d }) });
    restarts++;
    t += d;
  }
  return { segs, dots, events, phase, restarts, reason };
}

const lifeParams = (p: Params, broken: Set<string>): LifeParams => ({
  exitAfter: Number(p.exitAfter),
  exitCode: Number(p.exitCode),
  startup: Number(p.startup),
  hangAfter: Number(p.hangAfter),
  policy: p.policy as LifeParams['policy'],
  startupProbe: !!p.startupProbe,
  liveness: !!p.liveness,
  readiness: !!p.readiness,
  dbDown: broken.has('db'),
});

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const life = podLife(lifeParams(p, broken));
  const evs = [...life.events].sort((a, b) => a.t - b.t).slice(0, 16);
  return evs.map((e, i) => {
    const restarts = evs.slice(0, i + 1).filter((x) => x.id.startsWith('start-') && x.id !== 'start-1').length;
    const lastSeg = [...life.segs].reverse().find((s) => s.from <= e.t) ?? life.segs[0];
    const phase: Phase = e.id === 'final' ? life.phase : e.t < 2 ? 'Pending' : 'Running';
    const delay = lastSeg.state === 'backoff' ? lastSeg.to - lastSeg.from : 0;
    const code = lastSeg.state === 'terminated' ? Number(lastSeg.label?.slice(5)) : null;
    const stop = e.id === 'final' || i === evs.length - 1 && lastSeg.state === 'backoff'
      ? (lastSeg.state === 'backoff' ? { tool: `$ kubectl get pod web\nNAME   READY   STATUS             RESTARTS\nweb    0/1     CrashLoopBackOff   ${restarts}`, note: bi('Так это выглядит в жизни: под не исчезает, а счётчик перезапусков растёт всё медленнее. Причину ищут в kubectl logs --previous и в событиях пода.', 'This is how it looks in real life: the pod does not go away, and the restart counter grows slower and slower. The cause is found in kubectl logs --previous and in the pod’s events.') } : undefined)
      : undefined;
    return { id: e.id, caption: e.caption, focus: e.focus, state: { t: e.t, phase, segs: life.segs, dots: life.dots, restarts, delay, code }, ...(stop ? { stop } : {}) };
  });
}

const X0 = 150;
const W = 600;
const xs = (t: number) => X0 + (Math.min(t, HORIZON) / HORIZON) * W;
const ROWS = { phase: 40, state: 90, delay: 140, startup: 200, liveness: 232, readiness: 264, ready: 310 } as const;

export const podLifeScene: Scene<S> = {
  id: 'deep.pod-life',
  title: bi('Жизнь контейнера: перезапуски и проверки', 'The life of a container: restarts and probes'),
  summary: bi(
    'Лента времени на десять минут, время идёт слева направо. Верхняя полоса — фаза пода, ниже состояние контейнера: синий — работает, серый — создаётся, жёлтый — kubelet выжидает перед перезапуском, красный — завершился. Ниже дорожки трёх проверок: зелёная точка — проверка прошла, красная — нет. Внизу полоса условия пода Ready: зелёная, пока под готов принимать запросы.',
    'A ten-minute time tape, time runs left to right. The top band is the pod phase, below it the container state: blue is running, grey is being created, yellow is the kubelet waiting before a restart, red is exited. Below are the lanes of the three probes: a green dot is a passed probe, a red one a failed probe. At the bottom is the band of the pod’s Ready condition: green while the pod is ready to take requests.'),
  legend: [
    { cls: 'sw-run', text: bi('контейнер работает', 'the container is running') },
    { cls: 'sw-thr', text: bi('задержка перед перезапуском', 'the delay before a restart') },
    { cls: 'sw-err', text: bi('контейнер завершился', 'the container has exited') },
    { cls: 'sw-ok', text: bi('проверка прошла, под готов', 'the probe passed, the pod is ready') },
  ],
  knobs: [
    { id: 'exitAfter', group: bi('Приложение', 'Application'), label: bi('Процесс завершается сам', 'The process exits by itself'), kind: 'choice', default: '5', options: [
      { id: '0', label: bi('никогда', 'never') }, { id: '5', label: bi('через 5 с', 'after 5 s') }, { id: '30', label: bi('через 30 с', 'after 30 s') }] },
    { id: 'exitCode', group: bi('Приложение', 'Application'), label: bi('Код выхода процесса', 'Exit code of the process'), kind: 'choice', default: '1', options: [
      { id: '0', label: bi('0, успех', '0, success') }, { id: '1', label: bi('1, ошибка', '1, error') }] },
    { id: 'startup', group: bi('Приложение', 'Application'), label: bi('Сколько приложение загружается', 'How long the application takes to load'), kind: 'choice', default: '0', options: [
      { id: '0', label: bi('сразу готово', 'ready at once') }, { id: '40', label: bi('40 с', '40 s') }, { id: '90', label: bi('90 с', '90 s') }] },
    { id: 'hangAfter', group: bi('Приложение', 'Application'), label: bi('Приложение зависает', 'The application hangs'), kind: 'choice', default: '0', options: [
      { id: '0', label: bi('никогда', 'never') }, { id: '120', label: bi('через 2 минуты', 'after 2 minutes') }] },
    { id: 'policy', group: bi('Под', 'Pod'), label: bi('restartPolicy пода', 'The pod’s restartPolicy'), kind: 'choice', default: 'Always', options: [
      { id: 'Always', label: bi('Always', 'Always') }, { id: 'OnFailure', label: bi('OnFailure', 'OnFailure') }, { id: 'Never', label: bi('Never', 'Never') }] },
    { id: 'startupProbe', group: bi('Проверки', 'Probes'), label: bi('Проверка запуска, до двух минут', 'Startup probe, up to two minutes'), kind: 'toggle', default: false },
    { id: 'liveness', group: bi('Проверки', 'Probes'), label: bi('Проверка жизнеспособности, раз в 10 с, порог 3', 'Liveness probe, every 10 s, threshold 3'), kind: 'toggle', default: false },
    { id: 'readiness', group: bi('Проверки', 'Probes'), label: bi('Проверка готовности, раз в 10 с', 'Readiness probe, every 10 s'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'db', label: bi('Проверка жизнеспособности обращается к базе данных, а база недоступна', 'The liveness probe asks the database, and the database is down') }],
  asks: [
    {
      id: 'slow-start',
      prompt: bi('Приложение загружается 90 секунд, проверка жизнеспособности проверяет раз в 10 секунд с порогом 3, проверки запуска нет. Что покажет kubectl get pods через несколько минут?', 'The application takes 90 seconds to load, the liveness probe checks every 10 seconds with threshold 3, and there is no startup probe. What will kubectl get pods show after a few minutes?'),
      options: [
        { id: 'crash', text: bi('CrashLoopBackOff: приложение не успевает загрузиться', 'CrashLoopBackOff: the application never manages to load') },
        { id: 'running', text: bi('Running и 1/1: приложение загрузится и заработает', 'Running and 1/1: the application loads and works') },
        { id: 'pending', text: bi('Pending: kubelet ждёт загрузки', 'Pending: the kubelet waits for it to load') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'startup' && c.value === '90' && !!p.liveness && !p.startupProbe,
      resolve: (f) => (f.some((x) => x.state.restarts >= 2) ? 'crash' : 'running'),
      why: bi('Три неудачные проверки подряд занимают 30 секунд, и kubelet перезапускает контейнер раньше, чем приложение успевает загрузиться. Так повторяется при каждом запуске. Проверка запуска дала бы приложению до двух минут.', 'Three failed probes in a row take 30 seconds, and the kubelet restarts the container before the application has loaded. This repeats on every run. A startup probe would give the application up to two minutes.'),
    },
    {
      id: 'onfailure-zero',
      prompt: bi('Процесс завершается через 5 секунд с кодом 0, а restartPolicy пода OnFailure. Какой будет фаза пода?', 'The process exits after 5 seconds with code 0, and the pod’s restartPolicy is OnFailure. What will the pod phase be?'),
      options: [
        { id: 'Succeeded', text: bi('Succeeded', 'Succeeded') },
        { id: 'Running', text: bi('Running, контейнер перезапускается', 'Running, the container restarts') },
        { id: 'Failed', text: bi('Failed', 'Failed') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'policy' && c.value === 'OnFailure' && p.exitCode === '0' && p.exitAfter !== '0',
      resolve: (f) => (f[f.length - 1].state.phase),
      why: bi('OnFailure перезапускает только после ненулевого кода. Код 0 значит, что работа сделана, и под завершается в фазе Succeeded.', 'OnFailure restarts only after a non-zero code. Code 0 means the work is done, and the pod ends in the Succeeded phase.'),
    },
  ],
  cards: {
    phase: { title: bi('Фаза пода', 'Pod phase'), what: bi('Одно слово, которым kubelet описывает этап жизни пода: Pending, Running, Succeeded, Failed или Unknown. Фаза описывает под грубо: под в CrashLoopBackOff находится в фазе Running.', 'One word with which the kubelet describes the pod’s stage of life: Pending, Running, Succeeded, Failed or Unknown. The phase is coarse: a pod in CrashLoopBackOff is in the Running phase.'), who: bi('Kubelet узла пишет её в status.phase.', 'The node’s kubelet writes it to status.phase.'), see: "kubectl get pod web -o jsonpath='{.status.phase}'" },
    state: { title: bi('Состояние контейнера', 'Container state'), what: bi('Waiting с причиной, Running с временем запуска или Terminated с кодом выхода. Колонка STATUS в kubectl get pods показывает причину ожидания, если она есть.', 'Waiting with a reason, Running with the start time, or Terminated with the exit code. The STATUS column of kubectl get pods shows the waiting reason, if there is one.'), who: bi('Kubelet, после каждого изменения.', 'The kubelet, after every change.'), see: 'kubectl describe pod web' },
    delay: { title: bi('Задержка перезапуска', 'Restart back-off'), what: bi('Пауза перед очередным перезапуском упавшего контейнера: 10, 20, 40, 80, 160 и дальше по 300 секунд. Пока она идёт, контейнер в состоянии Waiting с причиной CrashLoopBackOff.', 'The pause before the next restart of a crashed container: 10, 20, 40, 80, 160 and then 300 seconds each. While it runs, the container is Waiting with the reason CrashLoopBackOff.'), who: bi('Kubelet считает её сам для каждого контейнера.', 'The kubelet keeps it for each container.'), see: 'kubectl get events --field-selector reason=BackOff' },
    probes: { title: bi('Проверки', 'Probes'), what: bi('Действия, которыми kubelet по расписанию узнаёт, как дела у приложения: команда в контейнере, HTTP-запрос, TCP-соединение или gRPC. Проверка запуска откладывает остальные, проверка жизнеспособности перезапускает зависший контейнер, проверка готовности снимает под с приёма запросов.', 'Actions with which the kubelet checks the application on a schedule: a command in the container, an HTTP request, a TCP connection or gRPC. The startup probe holds the others back, the liveness probe restarts a hung container, the readiness probe takes the pod off requests.'), who: bi('Их задаёт автор манифеста, выполняет kubelet.', 'The manifest author sets them; the kubelet runs them.'), see: 'kubectl describe pod web | grep -E "Liveness|Readiness|Startup"' },
    ready: { title: bi('Условие Ready', 'The Ready condition'), what: bi('Одно из условий пода в status.conditions: можно ли отправлять поду запросы. Когда проверки готовности нет, контейнер считается готовым сразу после запуска. Колонка READY в kubectl get pods показывает, сколько контейнеров пода готово.', 'One of the pod conditions in status.conditions: whether requests may be sent to the pod. Without a readiness probe, the container counts as ready as soon as it starts. The READY column of kubectl get pods shows how many of the pod’s containers are ready.'), who: bi('Kubelet по проверке готовности.', 'The kubelet, from the readiness probe.'), see: "kubectl get pod web -o jsonpath='{.status.conditions[?(@.type==\"Ready\")].status}'" },
    restarts: { title: 'RESTARTS', what: bi('Сколько раз kubelet перезапускал контейнер. Счётчик растёт всё медленнее, потому что растёт задержка.', 'How many times the kubelet has restarted the container. It grows slower and slower because the delay grows.'), who: bi('Kubelet, поле restartCount.', 'The kubelet, the restartCount field.'), see: 'kubectl get pods' },
  },
  size: (n) => (n ? { w: 780, h: 380 } : { w: 780, h: 380 }),
  run,
  draw(g, f) {
    const st = f.state;
    const label = (y: number, id: string, ru: string, en: string) => g.append(el(id, podLifeScene, '', text(10, y + 14, tr(bi(ru, en)), 'dx-small')));
    label(ROWS.phase, 'phase', 'фаза пода', 'pod phase');
    label(ROWS.state, 'state', 'контейнер', 'container');
    label(ROWS.delay, 'delay', 'задержка', 'back-off');
    label(ROWS.startup, 'probes', 'проверка запуска', 'startup');
    label(ROWS.liveness, 'probes', 'жизнеспособность', 'liveness');
    label(ROWS.readiness, 'probes', 'готовность', 'readiness');
    label(ROWS.ready, 'ready', 'условие Ready', 'Ready condition');
    g.append(rect(X0, ROWS.phase, W, 22, 'box', 3));
    g.append(text(X0 + 6, ROWS.phase + 15, st.phase, 'dx-mono dx-small'));
    // The phase stays Running through crashes: what changes is the container state below.
    if (st.phase === 'Running' && st.segs.some((s) => s.state === 'backoff' && s.from <= st.t)) {
      g.append(text(X0 + 90, ROWS.phase + 15, tr(bi('фаза не меняется, меняется состояние контейнера', 'the phase does not change; the container state does')), 'dx-small dx-muted'));
    }
    for (const s of st.segs) {
      if (s.from > st.t) continue;
      const to = Math.min(s.to, Math.max(st.t, s.from + 1));
      const cls = s.state === 'running' ? 'fill-mem' : s.state === 'backoff' ? 'fill-warn' : s.state === 'terminated' ? 'fill-err' : 'fill-idle';
      g.append(rect(xs(s.from), ROWS.state, Math.max(2, xs(to) - xs(s.from)), 26, cls, 2));
      if (s.state === 'backoff') g.append(rect(xs(s.from), ROWS.delay, Math.max(2, xs(to) - xs(s.from)), 16, 'fill-warn', 2), text(xs(s.from) + 2, ROWS.delay + 30, `${s.label ?? ''} ${tr(bi('с', 's'))}`, 'dx-small dx-mono'));
      if (s.state === 'terminated') g.append(text(xs(s.from) + 4, ROWS.state + 17, s.label ?? '', 'dx-small dx-mono'));
      if (s.ready) g.append(rect(xs(s.from), ROWS.ready, Math.max(2, xs(to) - xs(s.from)), 14, 'fill-ok', 2));
    }
    for (const d of st.dots) {
      if (d.t > st.t) continue;
      g.append(rect(xs(d.t) - 3, ROWS[d.kind] + 4, 6, 6, d.ok ? 'fill-ok' : 'fill-err', 3));
    }
    g.append(line([xs(st.t), 30], [xs(st.t), 340], 'wire-dash'));
    g.append(text(xs(st.t), 356, `${Math.round(st.t)} ${tr(bi('с', 's'))}`, 'dx-small dx-mono', 0, 'middle'));
    g.append(el('restarts', podLifeScene, '', rect(X0, 362, 180, 16, 'box', 3), text(X0 + 6, 374, `RESTARTS ${st.restarts}`, 'dx-small dx-mono')));
  },
  delta(_prev, next, c) {
    if (c.kind !== 'param' && c.kind !== 'break') return null;
    const last = next[next.length - 1].state;
    return fmt(bi('За первые десять минут kubelet перезапустил контейнер {n} раз, и под закончил отрезок в фазе {ph}.', 'In the first ten minutes the kubelet restarted the container {n} times, and the pod ended the span in the {ph} phase.'), { n: last.restarts, ph: last.phase });
  },
};
