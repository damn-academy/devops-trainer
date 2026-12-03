// deep.stop — PID 1, signals and zombies. The runtime on the left holds a
// countdown clock; the signal is an envelope that flies to process 1. A
// process 1 without a TERM handler makes the envelope bounce (the kernel
// rule of pid_namespaces(7)), the clock runs out and a red KILL envelope
// follows. tini catches TERM and passes it on. The second scenario
// ("Orphans") shows grandchildren adopted by process 1 that turn into
// zombies unless process 1 reaps them, until pids.max is reached.

import { ENT } from './entities';
import { s } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import { el, envelope, mover, rect, text, line, type Frame, type Params, type Pt, type Scene } from './kit';

export type Pid1 = 'plain' | 'handler' | 'shell' | 'tini';
export const PIDS_MAX = 32;

/** What `docker stop` (or kubelet) ends with: seconds spent and the exit code. */
export function stopOutcome(pid1: Pid1, grace: number): { seconds: number; code: number; killed: boolean } {
  if (pid1 === 'handler') return { seconds: 0.3, code: 0, killed: false };
  if (pid1 === 'tini') return { seconds: 0.1, code: 143, killed: false };
  return { seconds: grace, code: 137, killed: true };
}

/** Process 1 reaps adopted orphans when it is an init (tini) or a shell, which waits for any child. */
export function reaps(pid1: Pid1): boolean {
  return pid1 === 'tini' || pid1 === 'shell';
}

type Where = 'rt' | 'p1' | 'app' | 'bounce';
interface S {
  scenario: 'stop' | 'orphans';
  clock: number;
  grace: number;
  env: { kind: 'TERM' | 'KILL'; from?: Where; to: Where } | null;
  p1: boolean;
  app: boolean;
  code: string | null;
  /** Orphans: helper chain visible, the orphan adopted, zombies. */
  helper: 'none' | 'sh' | 'orphan' | 'zombie' | 'reaped';
  zombies: number;
}

const ear = (p: Pid1) => p === 'handler' || p === 'tini';
const p1Name = (p: Pid1) => (p === 'shell' ? 'sh -c "cd /app && node server.js"' : p === 'tini' ? 'tini -- node server.js' : 'node server.js');

function run(p: Params): Frame<S>[] {
  const pid1 = p.pid1 as Pid1;
  const k8s = p.runtime === 'k8s';
  const grace = k8s ? 30 : 10;
  const who = k8s ? bi('kubelet', 'kubelet') : bi('Docker', 'Docker');
  const base: S = { scenario: p.orphans ? 'orphans' : 'stop', clock: grace, grace, env: null, p1: true, app: true, code: null, helper: 'none', zombies: 0 };
  const frames: Frame<S>[] = [];
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    frames.push({ id, caption, focus, state: { ...prev, ...patch }, stop });
  };
  if (p.orphans) {
    push('o-start', bi(
      'Приложение в контейнере иногда запускает вспомогательную программу через оболочку: появляется процесс sh, а у него дочерний процесс convert.',
      'Now and then the application in the container starts a helper program through a shell: a sh process appears, and under it a child process, convert.'),
    'helper', { helper: 'sh' });
    push('o-adopt', bi(
      'Оболочка sh завершилась раньше своего ребёнка. Процесс convert остался сиротой, и ядро передаёт его процессу номер 1 этого пространства имён PID.',
      'The sh shell has exited before its child. The convert process is now an orphan, and the kernel hands it over to PID 1 of this PID namespace.'),
    'pid1', { helper: 'orphan' });
    if (reaps(pid1)) {
      push('o-reap', pid1 === 'tini'
        ? bi('Процесс convert завершился. Программа tini получает об этом сигнал CHLD, забирает его код выхода вызовом wait, и запись о процессе исчезает.', 'The convert process has exited. tini gets the CHLD signal, collects its exit code with wait, and the record of the process disappears.')
        : bi('Процесс convert завершился. Оболочка sh, которая стоит первым процессом, ждёт своих детей вызовом wait для любого ребёнка, поэтому забирает и код сироты, и запись исчезает.', 'The convert process has exited. The sh shell that stands as PID 1 waits for its children with a wait for any child, so it collects the orphan’s exit code too, and the record disappears.'),
      'pid1', { helper: 'reaped' });
      push('o-steady', fmt(bi(
        'Так повторяется каждый раз, и число занятых номеров процессов не растёт: в группе контейнера по-прежнему {n} процесса из {max}, разрешённых в pids.max.',
        'This repeats every time, and the number of used process IDs does not grow: the container group still has {n} processes out of the {max} that pids.max allows.'), { n: pid1 === 'tini' || pid1 === 'shell' ? 2 : 1, max: PIDS_MAX }),
      'pids', { zombies: 0 });
    } else {
      push('o-zombie', bi(
        'Процесс convert завершился, но процесс номер 1 — это приложение, которое не вызывает wait для чужих детей. Код выхода никто не забирает, и convert остаётся зомби: он ничего не делает, но держит номер процесса.',
        'The convert process has exited, but PID 1 is the application, which does not call wait for children it did not start. Nobody collects the exit code, and convert stays a zombie: it does nothing but holds a process ID.'),
      'zombie', { helper: 'zombie', zombies: 1 });
      push('o-pile', fmt(bi(
        'Это повторяется при каждом запуске вспомогательной программы, и зомби копятся. Счётчик занятых номеров дошёл до {max}, это предел pids.max группы контейнера.',
        'This repeats on every start of the helper, and zombies pile up. The counter of used IDs has reached {max}, which is the pids.max limit of the container group.'), { max: PIDS_MAX }),
      'pids', { helper: 'none', zombies: PIDS_MAX - 1 });
      push('o-fail', bi(
        'Следующая попытка запустить процесс упирается в pids.max, и ядро отвечает на fork ошибкой EAGAIN. Приложение больше не может запустить ни одного процесса, а в pids.events растёт счётчик max.',
        'The next attempt to start a process hits pids.max, and the kernel answers fork with EAGAIN. The application can no longer start a single process, and the max counter in pids.events grows.'),
      'pids', {}, { tool: 'sh: can\'t fork: Resource temporarily unavailable\n$ cat /sys/fs/cgroup/<container>/pids.events\nmax 1', note: bi('Так эту поломку узнают в жизни: в ps видно много процессов в состоянии Z, а запуск новых завершается ошибкой «Resource temporarily unavailable». Исправляется программой-init вроде tini.', 'This is how the fault looks in real life: ps shows many processes in state Z, and starting new ones fails with “Resource temporarily unavailable”. An init program such as tini fixes it.') });
    }
    return frames;
  }
  push('request', fmt(bi(
    'Вы останавливаете контейнер. {who} посылает процессу номер 1 сигнал TERM и запускает часы: процессу дано {g} секунд, чтобы завершиться самому.',
    'You stop the container. {who} sends PID 1 the TERM signal and starts the clock: the process has {g} seconds to exit by itself.'), { who: t(who), g: grace }), 'runtime', { env: { kind: 'TERM', to: 'rt' } });
  push('term-fly', bi(
    'Конверт TERM летит к процессу номер 1 контейнера. Ядро доставит его, только если у процесса назначен обработчик этого сигнала.',
    'The TERM envelope flies to PID 1 of the container. The kernel delivers it only if the process has set a handler for this signal.'), 'ear', { env: { kind: 'TERM', from: 'rt', to: 'p1' } });
  if (pid1 === 'plain' || pid1 === 'shell') {
    push('bounce', pid1 === 'plain'
      ? bi('У node server.js нет обработчика TERM, а действие по умолчанию для процесса номер 1 ядро не применяет. Конверт отскакивает: ядро не доставляет TERM процессу номер 1 без обработчика.', 'node server.js has no TERM handler, and the kernel does not apply the default action to PID 1. The envelope bounces: the kernel does not deliver TERM to PID 1 without a handler.')
      : bi('Первым процессом стоит оболочка sh: команда составная, поэтому оболочка не заменила себя приложением. Обработчика TERM у оболочки нет, конверт отскакивает от неё, а node внутри оболочки о сигнале так и не узнаёт.', 'The first process is the sh shell: the command is compound, so the shell has not replaced itself with the application. The shell has no TERM handler, the envelope bounces off it, and node inside the shell never learns about the signal.'),
    'ear', { env: { kind: 'TERM', from: 'p1', to: 'bounce' } });
    push('wait', fmt(bi(
      'Процесс работает дальше, как будто ничего не произошло, а часы среды идут. Через {g} секунд время ожидания кончается.',
      'The process keeps working as if nothing happened, while the runtime’s clock runs. After {g} seconds the waiting time is over.'), { g: grace }), 'clock', { env: null, clock: 0 });
    push('kill', bi(
      'Среда посылает KILL. Этот сигнал нельзя перехватить, и из родительского пространства имён он доходит до процесса номер 1 всегда. Ядро завершает процесс номер 1, а вместе с ним все процессы его пространства имён PID.',
      'The runtime sends KILL. This signal cannot be caught, and from the parent namespace it always reaches PID 1. The kernel ends PID 1, and with it every process of its PID namespace.'),
    'pid1', { env: { kind: 'KILL', from: 'rt', to: 'p1' }, p1: false, app: false });
    push('code', fmt(bi(
      'Остановка заняла {g} секунд, и контейнер завершился с кодом 137, то есть 128 + 9: процесс завершён сигналом KILL.',
      'The stop took {g} seconds, and the container exited with code 137, that is 128 + 9: the process was ended by KILL.'), { g: grace }), 'code', { env: null, code: '137 = 128 + 9' });
  } else if (pid1 === 'handler') {
    push('handled', bi(
      'У приложения есть обработчик TERM, поэтому ядро доставляет сигнал. Обработчик закрывает соединения, дописывает данные и вызывает exit(0).',
      'The application has a TERM handler, so the kernel delivers the signal. The handler closes connections, finishes writing data and calls exit(0).'),
    'ear', { env: null, p1: false, app: false });
    push('code', bi(
      'Контейнер остановился за доли секунды, часы не дошли до нуля, и код выхода 0: приложение завершилось само.',
      'The container stopped in a fraction of a second, the clock never reached zero, and the exit code is 0: the application exited by itself.'),
    'code', { code: '0', clock: grace - 0.3 });
  } else {
    push('forward', bi(
      'Первым процессом стоит tini, у неё есть обработчик TERM. Она принимает конверт и пересылает тот же сигнал приложению, своему дочернему процессу.',
      'The first process is tini, and it has a TERM handler. It takes the envelope and passes the same signal on to the application, its child process.'),
    'app', { env: { kind: 'TERM', from: 'p1', to: 'app' } });
    push('app-exit', bi(
      'Приложение не первый процесс, поэтому для него действует обработчик TERM по умолчанию, и оно завершается сразу. Tini видит, что ребёнок завершился, и выходит сама.',
      'The application is not PID 1, so the default TERM action applies to it, and it exits at once. tini sees that its child has exited and exits too.'),
    'app', { env: null, app: false, p1: false });
    push('code', bi(
      'Остановка заняла доли секунды, а код выхода 143, то есть 128 + 15: приложение завершилось по сигналу TERM, и это нормальная остановка.',
      'The stop took a fraction of a second, and the exit code is 143, that is 128 + 15: the application ended on TERM, which is a normal stop.'),
    'code', { code: '143 = 128 + 15', clock: grace - 0.1 });
  }
  return frames;
}

const posOf = (w: Where, narrow: boolean): Pt => {
  if (narrow) return ({ rt: [190, 95], p1: [190, 285], app: [190, 420], bounce: [300, 200] } as Record<Where, Pt>)[w];
  return ({ rt: [130, 120], p1: [430, 120], app: [650, 120], bounce: [250, 40] } as Record<Where, Pt>)[w];
};

export const stopScene: Scene<S> = {
  id: 'deep.stop',
  title: bi('Процесс номер 1: сигналы и зомби', 'PID 1: signals and zombies'),
  summary: bi(
    'Слева контейнерная среда с часами, которые отсчитывают время ожидания, справа процесс номер 1 контейнера и его дочерние процессы. Сигнал изображён конвертом, жёлтым для TERM и красным для KILL. Значок TERM на процессе показывает, назначен ли у него обработчик.',
    'On the left is the container runtime with a clock that counts the waiting time; on the right are PID 1 of the container and its children. A signal is an envelope: yellow is TERM, red is KILL. The TERM badge on a process shows whether it has a handler.'),
  legend: [
    { cls: 'sw-env', text: bi('сигнал TERM', 'the TERM signal') },
    { cls: 'sw-kill', text: bi('сигнал KILL', 'the KILL signal') },
    { cls: 'sw-ns', text: bi('пространство имён PID контейнера', 'the PID namespace of the container') },
    { cls: 'sw-zombie', text: bi('зомби: процесс завершился, но его код никто не забрал', 'a zombie: the process has exited but nobody collected its code') },
  ],
  knobs: [
    { id: 'runtime', label: bi('Кто останавливает контейнер', 'Who stops the container'), kind: 'choice', default: 'docker', options: [{ id: 'docker', label: bi('Docker, 10 с', 'Docker, 10 s') }, { id: 'k8s', label: bi('Kubernetes, 30 с', 'Kubernetes, 30 s') }] },
    { id: 'pid1', label: bi('Кто стоит первым процессом', 'What runs as PID 1'), kind: 'choice', default: 'plain', options: [
      { id: 'plain', label: bi('приложение без обработчика', 'the app without a handler') },
      { id: 'handler', label: bi('приложение с обработчиком', 'the app with a handler') },
      { id: 'shell', label: bi('sh -c с приложением', 'sh -c with the app') },
      { id: 'tini', label: bi('tini с приложением', 'tini with the app') }] },
    { id: 'orphans', label: bi('Сироты: показать, кто забирает коды выхода', 'Orphans: show who collects exit codes'), kind: 'toggle', default: false },
  ],
  asks: [{
    id: 'shell-seconds',
    prompt: bi('Первым процессом стоит `sh -c "cd /app && node server.js"`. Сколько секунд займёт `docker stop`?', 'PID 1 is `sh -c "cd /app && node server.js"`. How many seconds will `docker stop` take?'),
    options: [
      { id: '0', text: bi('Меньше секунды: оболочка передаст сигнал node', 'Under a second: the shell passes the signal on to node') },
      { id: '10', text: bi('10 секунд: сигнал никто не получит, и придёт KILL', '10 seconds: nobody gets the signal, and KILL follows') },
      { id: '30', text: bi('30 секунд, как в Kubernetes', '30 seconds, as in Kubernetes') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'pid1' && c.value === 'shell' && p.runtime === 'docker' && !p.orphans,
    resolve: (_f, p) => String(stopOutcome(p.pid1 as Pid1, p.runtime === 'k8s' ? 30 : 10).seconds >= 1 ? (p.runtime === 'k8s' ? 30 : 10) : 0),
    why: bi('Команда составная, поэтому оболочка остаётся процессом номер 1. Обработчика TERM она не назначает, ядро сигнал не доставляет, а сама оболочка ничего не пересылает node. Docker ждёт 10 секунд и посылает KILL.', 'The command is compound, so the shell stays PID 1. It sets no TERM handler, so the kernel does not deliver the signal, and the shell forwards nothing to node. Docker waits 10 seconds and sends KILL.'),
  }],
  cards: {
    runtime: { title: bi('Контейнерная среда', 'The container runtime'), what: bi('Программа, которая останавливает контейнер: посылает TERM, ждёт и посылает KILL.', 'The program that stops the container: it sends TERM, waits and sends KILL.'), who: bi('Команду даёте вы (docker stop) или kubelet при удалении пода.', 'You give the command (docker stop), or kubelet does when a pod is deleted.'), see: 'docker stop -t 10 web' },
    clock: { title: bi('Время ожидания', 'Grace period'), what: bi('Сколько среда ждёт после TERM, прежде чем послать KILL. В Docker 10 секунд, в Kubernetes 30 по умолчанию.', 'How long the runtime waits after TERM before sending KILL. Docker waits 10 seconds, Kubernetes 30 by default.'), who: bi('Флаг docker stop -t или поле пода terminationGracePeriodSeconds.', 'The docker stop -t flag or the pod field terminationGracePeriodSeconds.'), see: 'kubectl get pod web -o jsonpath={.spec.terminationGracePeriodSeconds}' },
    pid1: { title: bi('Процесс номер 1 контейнера', 'PID 1 of the container'), what: ENT.pid1, who: bi('Его запускает runc по полю process.args, то есть по CMD и ENTRYPOINT образа.', 'runc starts it from process.args, that is from the image’s CMD and ENTRYPOINT.'), see: 'docker top web' },
    ear: { title: bi('Обработчик TERM', 'The TERM handler'), what: ENT.signals, who: bi('Его назначает сама программа вызовом sigaction.', 'The program sets it with sigaction.'), see: 'grep SigCgt /proc/<pid>/status' },
    app: { title: bi('Приложение', 'The application'), what: bi('node server.js, когда первым стоит не оно. Как обычный процесс, оно получает действие TERM по умолчанию и завершается.', 'node server.js when it is not PID 1. As an ordinary process it gets the default TERM action and exits.'), who: bi('Его запускает процесс номер 1.', 'PID 1 starts it.'), see: 'ps -o pid,ppid,stat,args' },
    code: { title: bi('Код выхода', 'Exit code'), what: ENT.exitCodes, who: bi('Код забирает shim и передаёт среде.', 'The shim collects it and passes it to the runtime.'), see: 'docker inspect -f {{.State.ExitCode}} web' },
    helper: { title: bi('Вспомогательный процесс', 'The helper process'), what: bi('Процесс convert, который приложение запустило через оболочку sh.', 'The convert process the application started through the sh shell.'), who: bi('Его запускает приложение, например через system().', 'The application starts it, for example through system().'), see: 'ps -o pid,ppid,stat,args' },
    zombie: { title: bi('Зомби', 'Zombie'), what: ENT.zombie, who: bi('Остаётся после выхода процесса, пока родитель не вызовет wait.', 'It stays after the process exits until the parent calls wait.'), see: 'ps -eo pid,stat,args | grep " Z"' },
    pids: { title: 'pids.max', what: ENT.pids, who: bi('Предел записывает контейнерная среда, а в Kubernetes — kubelet по параметру podPidsLimit.', 'The container runtime writes it; in Kubernetes kubelet does, from podPidsLimit.'), see: 'cat /sys/fs/cgroup/<container>/pids.current' },
  },
  size: (n) => (n ? { w: 380, h: 600 } : { w: 780, h: 390 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const pid1 = v.p.pid1 as Pid1;
    const rt = posOf('rt', n), p1 = posOf('p1', n), ap = posOf('app', n);
    // Runtime with clock
    const frac = st.clock / st.grace;
    const cx = rt[0] + (n ? 90 : 0), cy = rt[1] + (n ? 0 : 70);
    g.append(el('runtime', stopScene, '', rect(rt[0] - 90, rt[1] - 34, 180, 52, 'box'),
      text(rt[0] - (n ? 40 : 0), rt[1] - 12, v.p.runtime === 'k8s' ? 'kubelet' : 'docker stop', 'dx-big', 0, 'middle'),
      text(rt[0] - (n ? 40 : 0), rt[1] + 6, v.p.runtime === 'k8s' ? 'kubectl delete pod web' : 'docker stop web', 'dx-mono dx-small dx-muted', 0, 'middle')));
    const arc = (fr: number) => {
      const a = 2 * Math.PI * fr - Math.PI / 2, r = 26;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      return fr >= 0.999 ? `M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z` : `M${cx} ${cy} L${cx} ${cy - r} A${r} ${r} 0 ${fr > 0.5 ? 1 : 0} 1 ${x} ${y} Z`;
    };
    if (st.scenario === 'stop') g.append(el('clock', stopScene, '', s('circle', { cx, cy, r: 30, class: 'box' }),
      s('path', { d: arc(Math.max(0, frac)), class: frac > 0.2 ? 'fill-warn' : 'fill-err', style: 'opacity:0.7' }),
      text(cx, cy + 5, `${Math.round(st.clock * 10) / 10} s`, 'dx-small dx-mono', 0, 'middle'),
      text(cx, cy + 46, t(bi('время ожидания', 'grace period')), 'dx-small dx-muted', 0, 'middle')));
    // PID namespace frame
    const nsX = n ? 20 : 300, nsY = n ? 190 : 60, nsW = n ? 340 : 460, nsH = n ? 390 : (st.scenario === 'stop' ? 180 : 320);
    g.append(s('rect', { x: nsX, y: nsY, width: nsW, height: nsH, rx: 8, class: 'box-ns' }));
    g.append(text(nsX + 10, nsY + 16, t(bi('пространство имён PID контейнера', 'PID namespace of the container')), 'dx-small dx-muted'));
    // PID 1
    const p1cls = st.p1 ? 'box-proc' : 'box-zombie';
    const p1g = el('pid1', stopScene, st.p1 ? '' : 'pale', rect(p1[0] - 100, p1[1] - 28, 200, 56, p1cls),
      text(p1[0], p1[1] - 8, 'PID 1', 'dx-big', 0, 'middle'),
      text(p1[0], p1[1] + 12, pid1 === 'tini' ? 'tini' : pid1 === 'shell' ? 'sh -c' : 'node server.js', 'dx-mono dx-small', 0, 'middle'));
    if (!st.p1) p1g.append(text(p1[0], p1[1] + 44, t(bi('завершён', 'ended')), 'dx-small dx-errt', 0, 'middle'));
    g.append(p1g);
    const has = ear(pid1);
    g.append(el('ear', stopScene, '', s('rect', { x: p1[0] - 138, y: p1[1] - 12, width: 54, height: 24, rx: 12, class: has ? 'box-ok' : 'box-err' }),
      text(p1[0] - 111, p1[1] + 4, has ? 'TERM ✓' : 'TERM ✗', 'dx-small', 0, 'middle')));
    // child app
    const child = pid1 === 'shell' || pid1 === 'tini';
    if (child) {
      const ag = el('app', stopScene, st.app ? '' : 'pale', rect(ap[0] - 80, ap[1] - 24, 160, 48, st.app ? 'box-proc' : 'box-zombie'),
        text(ap[0], ap[1] - 4, 'node server.js', 'dx-mono dx-small', 0, 'middle'),
        text(ap[0], ap[1] + 12, t(bi('дочерний процесс', 'child process')), 'dx-small dx-muted', 0, 'middle'));
      g.append(n ? line([p1[0], p1[1] + 28], [ap[0], ap[1] - 24], 'wire-thin') : line([p1[0] + 100, p1[1]], [ap[0] - 80, ap[1]], 'wire-thin'));
      g.append(ag);
    }
    // Envelope
    if (st.env) {
      const from = st.env.from ? posOf(st.env.from, n) : undefined;
      const to = posOf(st.env.to, n);
      const adj = (pt: Pt): Pt => [pt[0], pt[1] - (n ? 0 : 0)];
      const envEl = envelope([st.env.kind], st.env.kind === 'KILL' ? 'kill' : '', 64);
      const m = mover(from && adj(from), adj(to), v, envEl);
      g.append(m);
      if (st.env.to === 'bounce') g.append(text(to[0], to[1] - 26, t(bi('не доставлен', 'not delivered')), 'dx-small dx-errt', 0, 'middle'));
    }
    if (st.code) g.append(el('code', stopScene, 'dx-pop', rect(p1[0] - 90, p1[1] + 60, 180, 40, st.code.startsWith('137') ? 'box-err' : 'box-ok'),
      text(p1[0], p1[1] + 85, `exit ${st.code}`, 'dx-mono dx-big', 0, 'middle')));
    // Orphans
    if (st.scenario === 'orphans') {
      const hx = n ? 190 : 640, hy = n ? 420 : 260;
      const holder = child ? ap : p1;
      if (st.helper === 'sh') {
        g.append(el('helper', stopScene, 'dx-fade', rect(hx - 70, hy - 50, 140, 30, 'box-proc'), text(hx, hy - 31, 'sh -c convert', 'dx-mono dx-small', 0, 'middle'),
          rect(hx - 70, hy, 140, 30, 'box-proc'), text(hx, hy + 19, 'convert', 'dx-mono dx-small', 0, 'middle'), line([hx, hy - 20], [hx, hy], 'wire-thin')));
        g.append(line([holder[0], holder[1] + 24], [hx, hy - 50], 'wire-dash'));
      }
      if (st.helper === 'orphan' || st.helper === 'zombie') {
        const z = st.helper === 'zombie';
        g.append(line([p1[0], p1[1] + 28], [hx, hy], 'wire-dash'));
        g.append(el(z ? 'zombie' : 'helper', stopScene, '', rect(hx - 70, hy, 140, 30, z ? 'box-zombie' : 'box-proc'),
          text(hx, hy + 19, z ? 'Z convert <defunct>' : 'convert', 'dx-mono dx-small', 0, 'middle')));
        g.append(text(hx, hy - 6, t(bi('теперь ребёнок PID 1', 'now a child of PID 1')), 'dx-small dx-muted', 0, 'middle'));
      }
      if (st.helper === 'reaped') g.append(text(hx, hy + 19, t(bi('код забран, записи нет', 'code collected, record gone')), 'dx-small dx-okt', 0, 'middle'));
      // zombie pile and pids counter
      const zx = n ? 30 : 320, zy = n ? 470 : 300;
      for (let i = 0; i < Math.min(st.zombies, 24); i++) {
        g.append(el('zombie', stopScene, '', rect(zx + (i % 12) * (n ? 27 : 36), zy + Math.floor(i / 12) * 24, n ? 24 : 32, 20, 'box-zombie', 3),
          text(zx + (i % 12) * (n ? 27 : 36) + (n ? 12 : 16), zy + Math.floor(i / 12) * 24 + 14, 'Z', 'dx-small dx-muted', 0, 'middle')));
      }
      const used = 1 + (child ? 1 : 0) + st.zombies + (st.helper === 'sh' ? 2 : st.helper === 'orphan' || st.helper === 'zombie' ? 1 : 0);
      const px = n ? 30 : 30, py = n ? 160 : 260;
      g.append(el('pids', stopScene, '', rect(px, py, 220, 22, 'box', 3),
        rect(px, py, 220 * Math.min(1, used / PIDS_MAX), 22, used >= PIDS_MAX ? 'fill-err' : 'fill-ok', 3),
        text(px + 110, py + 38, t(fmt(bi('занято номеров: {u} из pids.max {m}', 'IDs in use: {u} of pids.max {m}'), { u: Math.min(used, PIDS_MAX), m: PIDS_MAX })), 'dx-small', 0, 'middle')));
    }
    void p1Name;
  },
  delta(_a, next, c, _p0, p1) {
    if (c.kind !== 'param' || p1.orphans) return null;
    const o = stopOutcome(p1.pid1 as Pid1, p1.runtime === 'k8s' ? 30 : 10);
    void next;
    return bi(`Теперь остановка займёт ${String(o.seconds).replace('.', ',')} с и закончится кодом ${o.code}.`, `Now the stop takes ${o.seconds} s and ends with code ${o.code}.`);
  },
};
