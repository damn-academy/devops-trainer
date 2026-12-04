// deep.pod-order — the start queue and the stop clock of a pod. Two init
// containers run one after the other, a native sidecar starts and hands the
// baton on at once, then the application starts. "Delete the pod" starts the
// grace clock: preStop, TERM, KILL if the clock runs out, then the sidecar,
// then the sandbox. A hook longer than the grace period is cut off: the
// kubelet still sends TERM and allows two more seconds before KILL.
// `stopPlan()` is the pure model the tests read.

import { bi, fmt, t as tr, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, line, type Frame, type Params, type Pt, type Scene } from '../../explainers/kit';

export interface StopParams {
  /** Seconds of the preStop hook (0: none). */
  preStop: number;
  grace: number;
  /** The application handles TERM and exits within a second. */
  handlesTerm: boolean;
  /** The sidecar is native (an init container with restartPolicy Always) or an ordinary container. */
  native: boolean;
}

export interface StopPlan {
  termAt: number;
  appExitAt: number;
  appCode: number;
  sidecarTermAt: number;
  sidecarExitAt: number;
  /** The sidecar shipped the application's last line. */
  shippedLast: boolean;
  podGoneAt: number;
}

/** The kubelet never gives a container less than this after TERM (minimumGracePeriodInSeconds). */
export const MIN_GRACE = 2;

export function stopPlan(p: StopParams): StopPlan {
  // When the period runs out during the hook, the kubelet stops waiting for it and sends TERM anyway.
  const termAt = Math.min(p.preStop, p.grace);
  const killAt = Math.max(p.grace, termAt + MIN_GRACE);
  const appExitAt = p.handlesTerm ? termAt + 1 : killAt;
  const appCode = p.handlesTerm ? 0 : 137;
  // A native sidecar gets TERM after the application, and also at least MIN_GRACE seconds.
  const sidecarTermAt = p.native ? appExitAt : 0;
  const sidecarExitAt = sidecarTermAt + 0.5;
  // The application writes its last line ("bye") when it exits on TERM; a KILL leaves no last line to ship.
  const shippedLast = appCode !== 137 && sidecarExitAt >= appExitAt;
  return { termAt, appExitAt, appCode, sidecarTermAt, sidecarExitAt, shippedLast, podGoneAt: Math.max(appExitAt, sidecarExitAt) + 0.5 };
}

type Who = 'wait' | 'migrate' | 'shipper' | 'app';
type Run = 'off' | 'run' | 'done' | 'fail' | 'stopping' | 'gone';
interface S {
  status: string;
  c: Record<Who, Run>;
  clock: number | null;
  grace: number;
  env: { kind: string; to: Who } | null;
  code: string | null;
  shipped: boolean | null;
}

const POS: Record<Who, Pt> = { wait: [120, 150], migrate: [120, 250], shipper: [360, 200], app: [600, 200] };

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const sp: StopParams = { preStop: Number(p.preStop), grace: Number(p.grace), handlesTerm: !!p.handlesTerm, native: p.sidecar === 'native' };
  const frames: Frame<S>[] = [];
  const base: S = { status: 'Pending', c: { wait: 'off', migrate: 'off', shipper: 'off', app: 'off' }, clock: null, grace: sp.grace, env: null, code: null, shipped: null };
  // The init containers in spec order: with a native sidecar it is the third of them.
  const inits: Who[] = sp.native ? ['wait', 'migrate', 'shipper'] : ['wait', 'migrate'];
  // As kubectl prints it: Init:N/M while an init container has not finished (a sidecar counts once started).
  const initStatus = (c: Record<Who, Run>): string => {
    const i = inits.findIndex((w) => !(c[w] === 'done' || (w === 'shipper' && c[w] === 'run')));
    return i < 0 ? 'PodInitializing' : `Init:${i}/${inits.length}`;
  };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S> & { cc?: Partial<Record<Who, Run>> }, stop?: Frame<S>['stop']) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    const { cc, ...rest } = patch;
    frames.push({ id, caption, focus, state: { ...prev, env: null, ...rest, c: { ...prev.c, ...(cc ?? {}) } }, ...(stop ? { stop } : {}) });
  };
  const at = (cc: Partial<Record<Who, Run>>) => initStatus({ ...base.c, ...(frames.length ? frames[frames.length - 1].state.c : {}), ...cc });
  const s1 = at({ wait: 'run' });
  push('init1', fmt(bi('Под создан. Kubelet запускает первый init-контейнер wait-db, а все остальные ждут: следующий начнётся, только когда этот завершится с кодом 0. Статус пода {s}.', 'The pod is created. The kubelet starts the first init container, wait-db, and all the others wait: the next one starts only when this one exits with code 0. The pod status is {s}.'), { s: s1 }), 'wait', { status: s1, cc: { wait: 'run' } });
  if (broken.has('initfail')) {
    push('init-fail', bi('База данных не отвечает, и wait-db завершается с ошибкой. Kubelet перезапускает его с растущей задержкой, приложение не запускается вовсе, а под остаётся в фазе Pending.', 'The database does not answer, and wait-db exits with an error. The kubelet restarts it with a growing delay, the application never starts, and the pod stays in the Pending phase.'), 'wait', { status: 'Init:CrashLoopBackOff', cc: { wait: 'fail' } },
      { tool: '$ kubectl get pod web\nNAME   READY   STATUS                  RESTARTS\nweb    0/2     Init:CrashLoopBackOff   3', note: bi('Так это выглядит в жизни. Причину показывает журнал init-контейнера: kubectl logs web -c wait-db.', 'This is how it looks in real life. The init container’s log shows the cause: kubectl logs web -c wait-db.') });
    return frames;
  }
  const s2 = at({ wait: 'done', migrate: 'run' });
  push('init2', fmt(bi('Wait-db дождался базы и завершился с кодом 0. Только теперь kubelet запускает второй init-контейнер, migrate. Статус {s}.', 'wait-db has seen the database and exited with code 0. Only now does the kubelet start the second init container, migrate. The status is {s}.'), { s: s2 }), 'migrate', { status: s2, cc: { wait: 'done', migrate: 'run' } });
  if (sp.native) {
    push('sidecar', bi('Migrate завершился. Следующий в списке init-контейнеров — спутник shipper с restartPolicy Always. Kubelet запускает его и не ждёт завершения: как только спутник запущен, очередь идёт дальше.', 'migrate has finished. Next in the init container list is the sidecar, shipper, with restartPolicy Always. The kubelet starts it and does not wait for it to exit: as soon as the sidecar is running, the queue moves on.'), 'shipper', { status: at({ migrate: 'done', shipper: 'run' }), cc: { migrate: 'done', shipper: 'run' } });
    push('app', bi('Последним kubelet запускает основной контейнер app. Спутник уже работает и успевает отправить первую строку журнала приложения. Фаза пода Running.', 'Last, the kubelet starts the main container, app. The sidecar is already running and ships the application’s very first log line. The pod phase is Running.'), 'app', { status: 'Running', cc: { app: 'run' } });
  } else {
    push('both', bi('Migrate завершился, и kubelet запускает основные контейнеры app и shipper одновременно: обычный контейнер в списке containers не получает никакого места в очереди.', 'migrate has finished, and the kubelet starts the main containers app and shipper at the same time: an ordinary container in the containers list gets no place in the queue.'), 'shipper', { status: 'Running', cc: { migrate: 'done', shipper: 'run', app: 'run' } });
  }
  if (!p.deleted) return frames;
  const plan = stopPlan(sp);
  push('delete', fmt(bi('Под удалили. Kubelet начинает остановку и запускает часы: на всё у контейнеров {g} секунд, это terminationGracePeriodSeconds.', 'The pod has been deleted. The kubelet starts stopping it and starts the clock: the containers have {g} seconds for everything, which is terminationGracePeriodSeconds.'), { g: sp.grace }), 'clock', { status: 'Terminating', clock: sp.grace });
  if (!sp.native) push('plain-term', bi('Обычный спутник — такой же основной контейнер, как app, поэтому он получает TERM сразу и завершается за полсекунды.', 'An ordinary sidecar is a main container like app, so it gets TERM at once and exits in half a second.'), 'shipper', { env: { kind: 'TERM', to: 'shipper' }, cc: { shipper: 'gone' } });
  if (sp.preStop) push('hook', fmt(bi('Kubelet выполняет в app хук preStop: пауза {h} секунд. Всё это время приложение продолжает отвечать на запросы, а остальной кластер успевает перестать слать их поду. Часы идут.', 'The kubelet runs the preStop hook in app: a {h}-second pause. All this time the application keeps answering requests, and the rest of the cluster has time to stop sending them to the pod. The clock is running.'), { h: sp.preStop }), 'app', { env: { kind: 'preStop', to: 'app' }, cc: { app: 'stopping' }, clock: Math.max(0, sp.grace - Math.min(sp.preStop, sp.grace)) });
  const late = sp.preStop >= sp.grace;
  const left = (x: number) => Math.max(0, sp.grace - x);
  if (late) {
    push('hook-long', bi('Хук длиннее срока: часы дошли до нуля, а хук ещё идёт. Kubelet перестаёт ждать хук, всё равно посылает приложению TERM и даёт ему ещё две секунды.', 'The hook is longer than the grace period: the clock has reached zero while the hook is still running. The kubelet stops waiting for the hook, sends TERM to the application anyway and gives it two more seconds.'), 'clock', { env: { kind: 'TERM', to: 'app' }, cc: { app: 'stopping' }, clock: 0 });
  } else {
    push('term', bi('Хук закончился, и kubelet просит контейнерную среду послать первому процессу app сигнал TERM.', 'The hook is over, and the kubelet asks the container runtime to send TERM to the first process of app.'), 'app', { env: { kind: 'TERM', to: 'app' }, cc: { app: 'stopping' }, clock: left(plan.termAt) });
  }
  if (sp.handlesTerm) push('app-exit', late
    ? bi('Приложение обработало TERM за эти две секунды: дописало последнюю строку bye и завершилось с кодом 0.', 'The application has handled TERM within those two seconds: it wrote its last line, bye, and exited with code 0.')
    : bi('Приложение обработало TERM: дописало последнюю строку bye и завершилось с кодом 0.', 'The application has handled TERM: it wrote its last line, bye, and exited with code 0.'), 'app', { cc: { app: 'gone' }, code: '0', clock: left(plan.appExitAt) });
  else push('app-kill', late
    ? bi('Приложение не обрабатывает TERM и работает дальше. Через две секунды kubelet посылает KILL, и контейнер завершается с кодом 137.', 'The application does not handle TERM and keeps running. Two seconds later the kubelet sends KILL: the exit code is 137.')
    : fmt(bi('Приложение не обрабатывает TERM и работает дальше. Через {g} секунд от начала остановки часы доходят до нуля, и kubelet посылает KILL, и контейнер завершается с кодом 137.', 'The application does not handle TERM and keeps running. {g} seconds after the stop began the clock reaches zero, and the kubelet sends KILL: the exit code is 137.'), { g: sp.grace }), 'clock', { env: { kind: 'KILL', to: 'app' }, cc: { app: 'gone' }, code: '137', clock: 0 });
  if (sp.native) push('sidecar-term', plan.sidecarTermAt >= sp.grace
    ? bi('Срок уже вышел, но и спутнику kubelet сначала посылает TERM и даёт две секунды. Спутник отправляет оставшиеся строки и завершается.', 'The grace period is already over, but the kubelet still sends the sidecar TERM first and gives it two seconds. The sidecar ships the remaining lines and exits.')
    : bi('Основной контейнер завершился, и только теперь kubelet посылает TERM спутнику shipper. Спутник отправляет оставшиеся строки и завершается.', 'The main container has exited, and only now does the kubelet send TERM to the shipper sidecar. The sidecar ships the remaining lines and exits.'), 'shipper', { env: { kind: 'TERM', to: 'shipper' }, cc: { shipper: 'gone' } });
  push('gone', plan.shippedLast
    ? bi('Последней kubelet останавливает песочницу с контейнером pause, и под исчезает из API. Последняя строка приложения bye дошла до получателя.', 'Last, the kubelet stops the sandbox with the pause container, and the pod disappears from the API. The application’s last line, bye, has reached its destination.')
    : bi('Последней kubelet останавливает песочницу с контейнером pause, и под исчезает из API. Но последняя строка приложения bye никуда не отправлена: спутник завершился раньше или приложение не успело её написать.', 'Last, the kubelet stops the sandbox with the pause container, and the pod disappears from the API. But the application’s last line, bye, was never shipped: the sidecar exited first, or the application never got to write it.'),
  'pod', { status: '', shipped: plan.shippedLast });
  return frames;
}

const NAMES: Record<Who, string> = { wait: 'wait-db', migrate: 'migrate', shipper: 'shipper', app: 'app' };

export const podOrderScene: Scene<S> = {
  id: 'deep.pod-order',
  title: bi('Порядок запуска и остановки пода', 'The start and stop order of a pod'),
  summary: bi(
    'Слева init-контейнеры wait-db и migrate, посередине спутник shipper, справа основной контейнер app. Контейнер, который работает, обведён синим, завершившийся бледнеет. Вверху статус пода, а при остановке — часы срока terminationGracePeriodSeconds. Конверты — хук preStop и сигналы TERM и KILL.',
    'On the left are the init containers wait-db and migrate, in the middle the shipper sidecar, on the right the main container, app. A running container has a blue frame, an exited one goes pale. At the top is the pod status, and during the stop the clock of terminationGracePeriodSeconds. The envelopes are the preStop hook and the TERM and KILL signals.'),
  legend: [
    { cls: 'sw-run', text: bi('контейнер работает', 'the container is running') },
    { cls: 'sw-env', text: bi('хук preStop или TERM', 'the preStop hook or TERM') },
    { cls: 'sw-kill', text: bi('сигнал KILL', 'the KILL signal') },
  ],
  knobs: [
    { id: 'sidecar', group: bi('Под', 'Pod'), label: bi('Как записан спутник shipper', 'How the shipper sidecar is written'), kind: 'choice', default: 'native', options: [
      { id: 'native', label: bi('в initContainers с restartPolicy: Always', 'in initContainers with restartPolicy: Always') },
      { id: 'plain', label: bi('обычным контейнером в containers', 'as an ordinary container in containers') }] },
    { id: 'grace', group: bi('Остановка', 'Stopping'), label: bi('Срок остановки (terminationGracePeriodSeconds)', 'Grace period (terminationGracePeriodSeconds)'), kind: 'choice', default: '30', options: [{ id: '10', label: bi('10 с', '10 s') }, { id: '30', label: bi('30 с', '30 s') }, { id: '60', label: bi('60 с', '60 s') }] },
    { id: 'preStop', group: bi('Остановка', 'Stopping'), label: bi('Хук preStop у app', 'The preStop hook of app'), kind: 'choice', default: '5', options: [{ id: '0', label: bi('нет', 'none') }, { id: '5', label: bi('sleep 5', 'sleep 5') }, { id: '40', label: bi('sleep 40', 'sleep 40') }] },
    { id: 'handlesTerm', group: bi('Остановка', 'Stopping'), label: bi('Приложение обрабатывает TERM', 'The application handles TERM'), kind: 'toggle', default: true },
    { id: 'deleted', label: bi('Под удалён', 'The pod is deleted'), kind: 'toggle', default: false, hidden: true },
  ],
  actions: [
    { id: 'delete', label: bi('Удалить под', 'Delete the pod'), apply: (p) => ({ ...p, deleted: true }), when: (p) => !p.deleted },
    { id: 'again', label: bi('Создать под заново', 'Create the pod again'), apply: (p) => ({ ...p, deleted: false }), when: (p) => !!p.deleted },
  ],
  breaks: [{ id: 'initfail', label: bi('Init-контейнер wait-db не дожидается базы данных', 'The init container wait-db never sees the database') }],
  asks: [{
    id: 'hook-code',
    prompt: bi('Хук preStop — sleep 40, срок остановки 30 секунд, приложение обрабатывает TERM. С каким кодом завершится app?', 'The preStop hook is sleep 40, the grace period is 30 seconds, and the application handles TERM. With which code will app exit?'),
    options: [{ id: '137', text: bi('137: срок кончится раньше хука, и kubelet сразу пошлёт KILL', '137: the period runs out before the hook, and the kubelet sends KILL at once') }, { id: '0', text: bi('0: приложение успеет обработать TERM', '0: the application manages to handle TERM') }, { id: '143', text: bi('143', '143') }],
    trigger: (c, p) => c.kind === 'action' && c.id === 'delete' && p.preStop === '40' && p.grace === '30' && !!p.handlesTerm,
    resolve: (f) => f.find((x) => x.state.code)?.state.code ?? '0',
    why: bi('Срок один на всю остановку и включает хук. Через тридцать секунд хук ещё идёт, и kubelet перестаёт его ждать: он посылает TERM и даёт ещё две секунды, прежде чем послать KILL. Приложение обрабатывает TERM за секунду и завершается с кодом 0. Код 137 был бы, если бы приложение TERM не обрабатывало.', 'The grace period covers the whole stop, hook included. After thirty seconds the hook is still running, and the kubelet stops waiting for it: it sends TERM and gives two more seconds before KILL. The application handles TERM within a second and exits with code 0. The code would be 137 if the application did not handle TERM.'),
  }],
  cards: {
    wait: { title: bi('Init-контейнер wait-db', 'Init container wait-db'), what: bi('Ждёт, пока откроется порт базы данных, и завершается с кодом 0. Пока он не завершился, следующий контейнер не запускается.', 'Waits until the database port opens and exits with code 0. Until it has exited, the next container does not start.'), who: bi('Kubelet, первым из списка initContainers.', 'The kubelet, first in the initContainers list.'), see: 'kubectl logs web -c wait-db' },
    migrate: { title: bi('Init-контейнер migrate', 'Init container migrate'), what: bi('Готовит данные для приложения и завершается. Init-контейнеры работают в той же песочнице и видят те же тома, что и приложение.', 'Prepares data for the application and exits. Init containers live in the same sandbox and see the same volumes as the application.'), who: bi('Kubelet, после wait-db.', 'The kubelet, after wait-db.'), see: 'kubectl describe pod web' },
    shipper: { title: bi('Спутник shipper', 'Sidecar shipper'), what: bi('Отправляет журнал приложения. Встроенный спутник запускается раньше приложения, а останавливается после него, поэтому успевает отправить последние строки.', 'Ships the application’s log. A native sidecar starts before the application and stops after it, so it gets to ship the last lines.'), who: bi('Kubelet; встроенный спутник записан в initContainers с restartPolicy: Always.', 'The kubelet; a native sidecar is written into initContainers with restartPolicy: Always.'), see: 'kubectl get pod web -o jsonpath={.spec.initContainers[*].restartPolicy}' },
    app: { title: bi('Основной контейнер app', 'Main container app'), what: bi('Контейнер с приложением. При остановке он получает сначала хук preStop, потом TERM, а если не успело завершиться за срок — KILL.', 'The application. When stopped it first gets the preStop hook, then TERM, and KILL if it has not exited within the period.'), who: bi('Kubelet, после всех init-контейнеров.', 'The kubelet, after all init containers.'), see: 'kubectl describe pod web' },
    clock: { title: 'terminationGracePeriodSeconds', what: bi('Срок на всю остановку пода, по умолчанию тридцать секунд. Хук preStop тратит его так же, как обработка TERM.', 'The period for stopping the whole pod, thirty seconds by default. The preStop hook spends it just as handling TERM does.'), who: bi('Поле описания пода; при удалении его можно изменить флагом --grace-period.', 'A pod spec field; it can be overridden on deletion with --grace-period.'), see: 'kubectl get pod web -o jsonpath={.spec.terminationGracePeriodSeconds}' },
    pod: { title: bi('Под', 'Pod'), what: bi('Статус пода в колонке STATUS: Init:N/M, пока работают init-контейнеры, PodInitializing, Running, Terminating при остановке.', 'The pod status in the STATUS column: Init:N/M while init containers run, PodInitializing, Running, Terminating while stopping.'), who: bi('Kubelet.', 'The kubelet.'), see: 'kubectl get pod web -w' },
  },
  size: () => ({ w: 780, h: 380 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    g.append(el('pod', podOrderScene, '', rect(20, 20, 740, 40, 'box', 6), text(36, 46, `${tr(bi('статус пода', 'pod status'))}: ${st.status || tr(bi('удалён', 'deleted'))}`, 'dx-mono')));
    g.append(text(120, 100, tr(bi('init-контейнеры, по одному', 'init containers, one by one')), 'dx-small dx-muted', 0, 'middle'));
    g.append(line([120, 178], [120, 222], 'wire-thin'));
    for (const w of Object.keys(POS) as Who[]) {
      const [x, y] = POS[w];
      const r = st.c[w];
      const cls = r === 'run' || r === 'stopping' ? 'box-proc' : r === 'fail' ? 'box-err' : 'box';
      const note = r === 'run' ? tr(bi('работает', 'running')) : r === 'stopping' ? tr(bi('останавливается', 'stopping')) : r === 'done' ? tr(bi('завершён, код 0', 'exited, code 0')) : r === 'fail' ? tr(bi('ошибка', 'error')) : r === 'gone' ? tr(bi('остановлен', 'stopped')) : tr(bi('ждёт очереди', 'waiting its turn'));
      g.append(el(w, podOrderScene, r === 'off' || r === 'gone' || r === 'done' ? 'pale' : '', rect(x - 90, y - 28, 180, 56, cls), text(x, y - 6, NAMES[w], 'dx-mono', 0, 'middle'), text(x, y + 14, note, 'dx-small dx-muted', 0, 'middle')));
    }
    if (st.clock !== null) {
      g.append(el('clock', podOrderScene, '', rect(560, 300, 200, 50, st.clock > 0 ? 'box-warn' : 'box-err', 6), text(660, 322, `${st.clock} / ${st.grace} ${tr(bi('с', 's'))}`, 'dx-mono dx-big', 0, 'middle'), text(660, 340, tr(bi('осталось от срока', 'left of the period')), 'dx-small dx-muted', 0, 'middle')));
    }
    if (st.env) g.append(mover([400, 330], [POS[st.env.to][0], POS[st.env.to][1] - 46], v, envelope([st.env.kind], st.env.kind === 'KILL' ? 'kill' : '', 80)));
    if (st.code) g.append(text(POS.app[0], POS.app[1] + 50, `exit ${st.code}`, st.code === '137' ? 'dx-mono dx-errt' : 'dx-mono dx-okt', 0, 'middle'));
    if (st.shipped !== null) g.append(text(360, 300, st.shipped ? tr(bi('строка bye отправлена', 'the bye line was shipped')) : tr(bi('строка bye не отправлена', 'the bye line was not shipped')), st.shipped ? 'dx-small dx-okt' : 'dx-small dx-errt', 0, 'middle'));
  },
  delta(_a, next, c, _p0, p1) {
    if (c.kind !== 'param' || !p1.deleted) return null;
    void next;
    const pl = stopPlan({ preStop: Number(p1.preStop), grace: Number(p1.grace), handlesTerm: !!p1.handlesTerm, native: p1.sidecar === 'native' });
    return fmt(bi('Теперь app получит TERM через {t} с после начала остановки и завершится с кодом {c}; последняя строка {s}.', 'Now app gets TERM {t} s after the stop begins and exits with code {c}; the last line {s}.'), { t: pl.termAt, c: pl.appCode, s: pl.shippedLast ? tr(bi('будет отправлена', 'will be shipped')) : tr(bi('не будет отправлена', 'will not be shipped')) });
  },
};
