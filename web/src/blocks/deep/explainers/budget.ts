// deep.budget — the budget of a cgroup. Two halves: a memory jar with
// the memory.high and memory.max marks, where processes are blocks that grow,
// and a CPU tape of 100 ms periods, where each thread is a lane that runs
// until the quota of cpu.max is spent and then stands hatched in red until
// the next period. The counters under the drawing are the real files.

import { ENT } from './entities';
import { cpuWeight } from './cgtree';
import { s } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import { el, nf, rect, type Knob, text, line, type Frame, type Params, type Scene } from './kit';
import { h } from '../../../core/dom';

export const PERIOD_MS = 100;
export const CORES = 8;
/** CPU time one request needs, split evenly between the threads. */
export const WORK_MS = 120;
/** Memory of the second process of the group (the shell that started the app). */
export const SH_MIB = 8;
const APP_START = 40;

export interface CpuSlice { period: number; runMs: number; throttledMs: number; cpuMs: number }
export interface CpuResult {
  runMs: number;
  throttled: boolean;
  slices: CpuSlice[];
  latencyMs: number;
  nrPeriods: number;
  nrThrottled: number;
  throttledUsec: number;
  /** Latency of the same request without any quota. */
  freeLatencyMs: number;
}

/**
 * The CFS bandwidth rule of cpu.max: in every period the group may use `quota`
 * ms of CPU time in total; `threads` threads run in parallel (up to the cores),
 * so the quota is spent after quota/threads ms of wall time, and the group then
 * waits for the next period.
 */
export function cpuRun(threads: number, quotaMs: number, workMs = WORK_MS, periodMs = PERIOD_MS, cores = CORES): CpuResult {
  const par = Math.max(1, Math.min(threads, cores));
  const capacity = par * periodMs;
  const limited = quotaMs < capacity;
  const perPeriod = limited ? quotaMs : capacity;
  const slices: CpuSlice[] = [];
  let left = workMs;
  let k = 0;
  while (left > 1e-9 && k < 50) {
    const cpu = Math.min(left, perPeriod);
    const run = cpu / par;
    left -= cpu;
    const throttled = left > 1e-9 && limited;
    slices.push({ period: k, runMs: run, throttledMs: throttled ? periodMs - run : 0, cpuMs: cpu });
    k++;
  }
  const last = slices[slices.length - 1];
  const latencyMs = (slices.length - 1) * periodMs + last.runMs;
  const nrThrottled = slices.filter((x) => x.throttledMs > 0).length;
  return {
    runMs: Math.min(periodMs, perPeriod / par),
    throttled: nrThrottled > 0,
    slices,
    latencyMs,
    nrPeriods: slices.length,
    nrThrottled,
    throttledUsec: Math.round(slices.reduce((n, x) => n + x.throttledMs, 0) * 1000),
    freeLatencyMs: workMs / par,
  };
}

export interface MemResult {
  total: number;
  crossesHigh: boolean;
  oom: boolean;
  /** memory.current at the end, MiB. */
  final: number;
  events: { high: number; max: number; oom: number; oom_kill: number };
}

/** The memory controller: above memory.high the kernel reclaims and slows the group down; a charge above memory.max that cannot be reclaimed starts the OOM killer. */
export function memRun(wantMiB: number, highMiB: number, maxMiB: number): MemResult {
  const total = wantMiB + SH_MIB;
  const oom = total > maxMiB;
  const crossesHigh = highMiB < maxMiB && total > highMiB;
  const reached = Math.min(total, maxMiB);
  const high = crossesHigh ? Math.max(1, Math.ceil((reached - highMiB) / 16)) : 0;
  return {
    total,
    crossesHigh,
    oom,
    final: oom ? SH_MIB : total,
    events: { high, max: oom ? 1 : 0, oom: oom ? 1 : 0, oom_kill: oom ? 1 : 0 },
  };
}

/** cpu.weight of a request in millicores, as kubelet writes it on cgroup v2 with runc 1.4, crun 1.23 and newer (see cgtree.ts). */
export function weightOf(milli: number): number {
  return cpuWeight(milli);
}

type Part = 'mem' | 'cpu' | 'nb';
interface S {
  part: Part;
  app: number | null;
  current: number;
  events: MemResult['events'];
  slowed: boolean;
  lantern: boolean;
  oomCode: boolean;
  periods: number;
  cpuShown: 'none' | 'first' | 'all';
  quotaGone: boolean;
}

const MEM = bi('Память группы', 'Memory of the group');
const CPU = bi('Процессор группы', 'CPU of the group');
const NB = bi('Сосед по машине', 'The neighbour on the machine');

const mib = (n: number) => `${Math.round(n)}M`;

function run(p: Params): Frame<S>[] {
  const want = Number(p.want), high = Number(p.high), max = Number(p.max);
  const m = memRun(want, high, max);
  const c = cpuRun(Number(p.threads), Number(p.quota));
  const base: S = { part: 'mem', app: APP_START, current: APP_START + SH_MIB, events: { high: 0, max: 0, oom: 0, oom_kill: 0 }, slowed: false, lantern: false, oomCode: false, periods: 0, cpuShown: 'none', quotaGone: false };
  const frames: Frame<S>[] = [];
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    frames.push({ id, caption, focus, state: { ...prev, ...patch } });
  };
  push('mem-start', fmt(bi(
    'В группе два процесса: оболочка занимает {sh} МиБ, приложение пока {app} МиБ. Ядро складывает их память в общий счётчик группы, и в файле memory.current сейчас {cur} МиБ.',
    'The group has two processes: the shell uses {sh} MiB, and the application {app} MiB so far. The kernel adds their memory into one counter for the group, and memory.current now shows {cur} MiB.'),
  { sh: SH_MIB, app: APP_START, cur: APP_START + SH_MIB }), 'jar', {});
  const firstStop = m.crossesHigh ? high : Math.min(m.total, max);
  push('mem-grow', m.crossesHigh || m.oom
    ? fmt(bi('Приложение запрашивает ещё память, и уровень в сосуде растёт до {to} МиБ. Пока он ниже отметок, ядро выдаёт память без задержек.', 'The application asks for more memory, and the level in the jar rises to {to} MiB. While it stays below the marks, the kernel hands memory out without delay.'), { to: Math.round(firstStop) })
    : fmt(bi('Приложение запрашивает ещё память и доходит до {want} МиБ. Вся группа занимает {to} МиБ, это ниже обеих отметок, поэтому ядро ничего не ограничивает.', 'The application asks for more memory and reaches {want} MiB. The whole group uses {to} MiB, which is below both marks, so the kernel limits nothing.'), { want, to: m.total }),
  'app', { app: firstStop - SH_MIB, current: firstStop });
  if (m.crossesHigh) {
    const reached = Math.min(m.total, max);
    push('mem-high', fmt(bi(
      'Уровень перешёл отметку memory.high ({high} МиБ). Ядро начинает отбирать у группы страницы памяти и притормаживает её процессы, а счётчик high в файле memory.events растёт. Процесс не завершается: memory.high только замедляет группу, и уровень доходит до {to} МиБ.',
      'The level has passed the memory.high mark ({high} MiB). The kernel starts reclaiming pages from the group and slows its processes down, and the high counter in memory.events grows. No process is ended: memory.high only slows the group, and the level reaches {to} MiB.'),
    { high, to: Math.round(reached) }), 'line-high', { app: reached - SH_MIB, current: reached, slowed: true, events: { ...m.events, max: 0, oom: 0, oom_kill: 0 } });
  }
  if (m.oom) {
    push('mem-max', fmt(bi(
      'Приложению нужно {want} МиБ, а вся группа упирается в memory.max ({max} МиБ). Отобрать нечего, поэтому ядро запускает внутри группы OOM killer. Он выбирает процесс с наибольшим oom_score, то есть самый большой, и это приложение.',
      'The application needs {want} MiB, and the whole group hits memory.max ({max} MiB). There is nothing left to reclaim, so the kernel starts the OOM killer inside the group. It picks the process with the highest oom_score, that is the largest one, which is the application.'),
    { want, max }), 'oom', { app: max - SH_MIB, current: max, lantern: true, events: { ...m.events, oom: 1, oom_kill: 0 } });
    push('mem-kill', bi(
      'OOM killer завершает приложение сигналом KILL, и его память возвращается: в группе остаётся только оболочка. В memory.events счётчик oom_kill стал равен 1, а Kubernetes покажет у такого контейнера статус OOMKilled и код выхода 137, то есть 128 + 9.',
      'The OOM killer ends the application with the KILL signal, and its memory comes back: only the shell is left in the group. The oom_kill counter in memory.events is now 1, and Kubernetes would show this container as OOMKilled with exit code 137, which is 128 + 9.'),
    'app', { app: null, current: SH_MIB, lantern: false, slowed: false, oomCode: true, events: m.events });
  }
  // CPU.
  const run1 = c.slices[0];
  push('cpu-burst', fmt(bi(
    'Теперь процессор. Приходит запрос, и {n} потоков приложения одновременно берутся за работу. Запросу нужно {work} мс процессорного времени, а квота cpu.max разрешает группе {q} мс в каждом периоде по 100 мс.',
    'Now the CPU. A request arrives, and {n} threads of the application start working on it at once. The request needs {work} ms of CPU time, and the cpu.max quota allows the group {q} ms in every 100 ms period.'),
  { n: Number(p.threads), work: WORK_MS, q: Number(p.quota) }), 'tape', { part: 'cpu', cpuShown: 'none' });
  if (c.throttled) {
    push('cpu-throttle', fmt(bi(
      'Потоки работают параллельно и вместе тратят квоту за {run} мс реального времени. Квота кончилась, и ядро останавливает всю группу до конца периода, на {stop} мс: это красная штриховка. В файле cpu.stat растут счётчики nr_throttled и throttled_usec.',
      'The threads run in parallel and spend the quota together in {run} ms of wall time. The quota is gone, and the kernel stops the whole group until the end of the period, for {stop} ms: that is the red hatching. The nr_throttled and throttled_usec counters in cpu.stat grow.'),
    { run: nf(run1.runMs, 2), stop: nf(run1.throttledMs, 2) }), 'quota', { cpuShown: 'first' });
  } else {
    push('cpu-free', fmt(bi(
      'Квоты хватает: {n} потоков заканчивают работу за {run} мс, не исчерпав её, и ядро ни разу не останавливает группу.',
      'The quota is enough: {n} threads finish the work in {run} ms without spending it all, and the kernel never stops the group.'),
    { n: Number(p.threads), run: nf(run1.runMs, 2) }), 'quota', { cpuShown: 'first' });
  }
  push('cpu-latency', c.throttled
    ? fmt(bi(
      'Работа растянулась на {k} периода, и ответ готов через {lat} мс вместо {free} мс без квоты. В среднем за секунду группа заняла {work} мс процессора, то есть {pct} % одного ядра, поэтому график загрузки выглядит спокойно, а задержку объясняет только cpu.stat.',
      'The work stretched over {k} periods, and the answer is ready after {lat} ms instead of {free} ms without the quota. On average over a second the group used {work} ms of CPU, that is {pct} % of one core, so the load graph looks calm, and only cpu.stat explains the delay.'),
    { k: c.nrPeriods, lat: nf(c.latencyMs, 1), free: nf(c.freeLatencyMs, 1), work: WORK_MS, pct: Math.round(WORK_MS / 10) })
    : fmt(bi(
      'Ответ готов через {lat} мс, столько же, сколько потокам нужно без квоты. Счётчик nr_throttled в cpu.stat остался нулевым.',
      'The answer is ready after {lat} ms, exactly as long as the threads need without any quota. The nr_throttled counter in cpu.stat stays at zero.'),
    { lat: nf(c.latencyMs, 1) }), 'latency', { cpuShown: 'all' });
  const w = Number(p.nbWeight);
  const share = p.nbBusy ? 100 / (100 + w) : 1;
  push('nb-share', p.nbBusy
    ? fmt(bi(
      'Снимем квоту (cpu.max = max) и поставим рядом соседнюю группу, которая тоже загружает все ядра. Теперь процессор делится по весам cpu.weight: у нашей группы 100, у соседа {w}, поэтому наша группа получает {pct} % машины.',
      'Now remove the quota (cpu.max = max) and put a neighbour group next to ours that also keeps all cores busy. The CPU is now shared by cpu.weight: our group has 100 and the neighbour {w}, so our group gets {pct} % of the machine.'),
    { w, pct: Math.round(share * 100) })
    : bi(
      'Снимем квоту (cpu.max = max). Соседняя группа сейчас ничего не делает, поэтому веса ни на что не влияют, и наша группа занимает все восемь ядер машины.',
      'Now remove the quota (cpu.max = max). The neighbour group is idle right now, so the weights change nothing, and our group takes all eight cores of the machine.'),
  'weights', { part: 'nb', quotaGone: true });
  if (p.nbBusy) push('nb-latency', fmt(bi(
    'Поэтому тот же запрос выполняется {lat} мс вместо {free} мс, когда сосед простаивает. Ядро группу не останавливает, и nr_throttled остаётся нулевым: замедление видно только по времени ответа и проходит, когда сосед освобождает процессор.',
    'So the same request takes {lat} ms instead of {free} ms with an idle neighbour. The kernel never stops the group, and nr_throttled stays at zero: the slowdown shows only in the response time and ends when the neighbour frees the CPU.'),
  { lat: nf(nbLatency(Number(p.threads), share), 1), free: nf(nbLatency(Number(p.threads), 1), 1) }), 'latency', { part: 'nb', quotaGone: true });
  return frames;
}

/**
 * Latency of the same request without a quota while a busy neighbour shares
 * the machine by cpu.weight: the group gets `share` of the cores, and its
 * threads cannot run on more cores than that.
 */
export function nbLatency(threads: number, share: number, workMs = WORK_MS, cores = CORES): number {
  return workMs / Math.max(1e-9, Math.min(threads, cores * share));
}

function makeBudget(id: string, parts: Part[], title: Bi, summary: Bi): Scene<S> {
  const self: Scene<S> = {
  id,
  title,
  summary,
  legend: [
    { cls: 'sw-mem', text: bi('память процесса в группе', 'memory of a process in the group') },
    { cls: 'sw-run', text: bi('поток работает на процессоре', 'a thread runs on the CPU') },
    { cls: 'sw-thr', text: bi('группа остановлена до конца периода', 'the group is stopped until the end of the period') },
    { cls: 'sw-idle', text: bi('потоку больше нечего делать', 'the thread has nothing left to do') },
  ],
  knobs: ([
    { id: 'want', label: bi('Сколько памяти просит приложение', 'How much memory the application asks for'), kind: 'range', min: 64, max: 400, step: 8, default: 300, unit: bi('МиБ', 'MiB'), group: MEM },
    { id: 'high', label: bi('Мягкий предел memory.high', 'Soft limit memory.high'), kind: 'range', min: 64, max: 512, step: 8, default: 200, unit: bi('МиБ', 'MiB'), group: MEM },
    { id: 'max', label: bi('Жёсткий предел memory.max', 'Hard limit memory.max'), kind: 'range', min: 64, max: 512, step: 8, default: 256, unit: bi('МиБ', 'MiB'), group: MEM },
    { id: 'threads', label: bi('Сколько потоков работают одновременно', 'How many threads work at once'), kind: 'range', min: 1, max: 8, step: 1, default: 8, group: CPU },
    { id: 'quota', label: bi('Квота cpu.max на период 100 мс', 'cpu.max quota per 100 ms period'), kind: 'range', min: 10, max: 800, step: 10, default: 50, unit: bi('мс', 'ms'), group: CPU },
    { id: 'nbBusy', label: bi('Соседняя группа тоже загружает процессор', 'The neighbour group also keeps the CPU busy'), kind: 'toggle', default: true, group: NB },
    { id: 'nbWeight', label: bi('Вес cpu.weight соседа (у нашей группы 100)', 'The neighbour’s cpu.weight (ours is 100)'), kind: 'range', min: 1, max: 400, step: 1, default: 300, group: NB },
  ] as Knob[]).filter((k) => (k.group === MEM ? parts.includes('mem') : k.group === CPU ? parts.includes('cpu') : parts.includes('nb'))),
  asks: [{
    id: 'run-ms',
    prompt: bi('Квота 50 мс на 100 мс, восемь потоков работают одновременно. Сколько миллисекунд реального времени группа будет работать в каждом периоде?', 'The quota is 50 ms per 100 ms, and eight threads work at once. How many milliseconds of wall time will the group run in each period?'),
    options: [
      { id: '6', text: bi('Около 6 мс, а остаток периода группа стоит', 'About 6 ms, and the rest of the period the group stands still') },
      { id: '50', text: bi('50 мс, а остаток периода группа стоит', '50 ms, and the rest of the period the group stands still') },
      { id: '100', text: bi('Все 100 мс, но каждый поток медленнее', 'All 100 ms, but every thread is slower') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'cpu-throttle' && Number(p.threads) === 8 && Number(p.quota) === 50,
    resolve: (_f, p) => {
      const r = cpuRun(Number(p.threads), Number(p.quota)).runMs;
      return r < 10 ? '6' : r < 75 ? '50' : '100';
    },
    why: bi('Квота считает процессорное время всех потоков вместе. Восемь потоков тратят 50 мс за 50 / 8 = 6,25 мс реального времени, и ядро останавливает группу до конца периода.', 'The quota counts the CPU time of all threads together. Eight threads spend 50 ms in 50 / 8 = 6.25 ms of wall time, and the kernel stops the group until the end of the period.'),
  }],
  cards: {
    jar: { title: bi('Контрольная группа lab и её память', 'The lab cgroup and its memory'), what: ENT.cgroup, who: bi('Группу создаёт mkdir в /sys/fs/cgroup, в Kubernetes её создаёт kubelet через контейнерную среду.', 'mkdir in /sys/fs/cgroup creates the group; in Kubernetes kubelet creates it through the container runtime.'), see: 'cat /sys/fs/cgroup/lab/memory.current' },
    app: { title: bi('Процесс приложения', 'The application process'), what: bi('Самый большой процесс группы. Его память входит в memory.current группы.', 'The largest process of the group. Its memory counts towards memory.current of the group.'), who: bi('Его запускает оболочка, номер процесса записан в cgroup.procs.', 'The shell starts it; its PID is in cgroup.procs.'), see: 'cat /sys/fs/cgroup/lab/cgroup.procs' },
    sh: { title: bi('Процесс оболочки', 'The shell process'), what: bi('Второй процесс группы, маленький. OOM killer выбирает не его, потому что его oom_score ниже.', 'The second, small process of the group. The OOM killer does not pick it, because its oom_score is lower.'), who: bi('Вы запустили его и записали его номер в cgroup.procs.', 'You started it and wrote its PID into cgroup.procs.'), see: 'cat /proc/$$/oom_score' },
    'line-high': { title: 'memory.high', what: ENT.memHigh, who: bi('Записываете вы или контейнерная среда.', 'You or the container runtime write it.'), see: 'cat /sys/fs/cgroup/lab/memory.high' },
    'line-max': { title: 'memory.max', what: ENT.memMax, who: bi('Записываете вы или kubelet через контейнерную среду.', 'You, or kubelet through the container runtime.'), see: 'cat /sys/fs/cgroup/lab/memory.max' },
    oom: { title: 'OOM killer', what: bi('Часть ядра, которая при нехватке памяти выбирает процесс по oom_score и завершает его сигналом KILL. В группе с memory.max он выбирает только среди процессов этой группы.', 'The part of the kernel that, when memory runs out, picks a process by oom_score and ends it with KILL. In a group with memory.max it picks only among the processes of that group.'), who: bi('Ядро вызывает его само.', 'The kernel calls it by itself.'), see: 'cat /sys/fs/cgroup/lab/memory.events' },
    tape: { title: bi('Лента процессорного времени', 'The CPU time tape'), what: bi('Время слева направо, по периодам в 100 мс. Каждая дорожка — поток приложения: зелёным он работает, красной штриховкой стоит, серым ему нечего делать.', 'Time from left to right, in 100 ms periods. Each lane is a thread of the application: green means it runs, red hatching means it stands, grey means it has nothing to do.'), who: bi('Время раздаёт планировщик ядра.', 'The kernel scheduler hands out the time.'), see: 'cat /sys/fs/cgroup/lab/cpu.stat' },
    quota: { title: bi('Квота cpu.max', 'The cpu.max quota'), what: ENT.cpuMax, who: bi('Лимит процессора контейнера Kubernetes kubelet переводит в cpu.max.', 'kubelet turns the CPU limit of a Kubernetes container into cpu.max.'), see: 'cat /sys/fs/cgroup/lab/cpu.max' },
    latency: { title: bi('Задержка ответа', 'Response latency'), what: bi('Время от прихода запроса до готового ответа. Остановки по квоте прибавляются к нему целиком.', 'The time from the request arriving to the answer being ready. Stops caused by the quota add to it in full.'), who: bi('Её измеряет клиент или мониторинг приложения.', 'The client or the application monitoring measures it.'), see: 'curl -w "%{time_total}\\n" -o /dev/null -s http://app/' },
    weights: { title: 'cpu.weight', what: ENT.cpuWeight, who: bi('Записываете вы или kubelet.', 'You or kubelet write it.'), see: 'cat /sys/fs/cgroup/lab/cpu.weight' },
    neighbour: { title: bi('Соседняя группа', 'The neighbour group'), what: bi('Другая контрольная группа на той же машине, например другой под.', 'Another cgroup on the same machine, such as another pod.'), who: bi('Её создаёт тот же kubelet для другого пода.', 'The same kubelet creates it for another pod.'), see: 'cat /sys/fs/cgroup/other/cpu.weight' },
  },
  size: (narrow) => (parts.length === 3 ? (narrow ? { w: 380, h: 860 } : { w: 780, h: 440 }) : parts[0] === 'mem' ? (narrow ? { w: 380, h: 420 } : { w: 460, h: 420 }) : (narrow ? { w: 380, h: 440 } : { w: 720, h: 360 })),
  run: (p) => run(p).filter((f) => parts.includes(f.state.part)),
  draw(g, f, v) {
    const st = f.state;
    const defs = s('defs', {}, s('pattern', { id: 'dx-hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
      s('rect', { width: 6, height: 6, class: 'fill-idle', style: 'fill: var(--c-err-bg)' }), s('line', { x1: 0, y1: 0, x2: 0, y2: 6, class: 'hatch-line' })));
    g.append(defs);
    const P = v.p;
    // ── Memory jar ──
    const memOn = parts.includes('mem'), cpuOn = parts.includes('cpu');
    if (memOn) {
    const jx = v.narrow ? 70 : (cpuOn ? 60 : 120), jy = 56, jw = 170, jh = 300;
    const scale = (mb: number) => jy + jh - (mb / 512) * jh;
    const memPale = st.part !== 'mem';
    const jar = el('jar', self, memPale ? 'pale' : '',
      rect(jx, jy, jw, jh, 'box', 4),
      text(jx + jw / 2, jy - 26, t(bi('Память группы lab', 'Memory of the lab group')), 'dx-big', 0, 'middle'),
      text(jx + jw / 2, jy - 10, `memory.current = ${mib(st.current)}`, 'dx-mono dx-small', 0, 'middle'),
    );
    g.append(jar);
    // processes stacked from the bottom
    const shTop = scale(SH_MIB);
    g.append(el('sh', self, memPale ? 'pale' : '', rect(jx + 6, shTop, jw - 12, jy + jh - shTop - 2, 'fill-mem', 2), text(jx + jw / 2, jy + jh + 14, `sh ${SH_MIB}M`, 'dx-small dx-muted', 0, 'middle')));
    if (st.app !== null) {
      const top = scale(SH_MIB + st.app);
      const appEl = el('app', self, memPale ? 'pale' : '',
        rect(jx + 6, top, jw - 12, shTop - top - 2, 'fill-mem', 2),
        text(jx + jw / 2, Math.min(top + 18, shTop - 6), `app ${mib(st.app)}`, 'dx-small', 0, 'middle'));
      if (st.slowed) appEl.append(text(jx + jw / 2, Math.min(top + 34, shTop - 20), t(bi('замедлено', 'slowed down')), 'dx-small dx-errt', 0, 'middle'));
      if (v.animate && f.id === 'mem-grow') appEl.classList.add('dx-fade');
      g.append(appEl);
    } else {
      g.append(text(jx + jw / 2, shTop - 20, t(bi('приложение завершено', 'application ended')), 'dx-small dx-errt', 0, 'middle'));
    }
    const high = Number(P.high), max = Number(P.max);
    if (high < max) g.append(el('line-high', self, memPale ? 'pale' : '', line([jx - 8, scale(high)], [jx + jw + 8, scale(high)], 'line-high'), text(jx + jw + 12, scale(high) + 4, `high ${high}M`, 'dx-small dx-mono')));
    g.append(el('line-max', self, memPale ? 'pale' : '', line([jx - 8, scale(max)], [jx + jw + 8, scale(max)], 'line-max'), text(jx + jw + 12, scale(max) + 4, `max ${max}M`, 'dx-small dx-mono')));
    // OOM killer with a lantern
    const ox = jx - 38, oy = scale(max) + 30;
    const killer = el('oom', self, st.lantern ? 'dx-pop' : (memPale ? 'gone' : 'pale'),
      s('circle', { cx: ox, cy: oy, r: 13, class: st.lantern ? 'box-err' : 'box' }),
      text(ox, oy + 4, 'OOM', 'dx-small', 0, 'middle'),
      st.lantern ? s('path', { d: `M${ox + 13} ${oy - 4} L${jx + jw / 2} ${scale(max) + 8} L${jx + jw / 2} ${scale(max) + 40} Z`, style: 'fill: var(--c-warn); opacity: 0.35' }) : null as any,
    );
    g.append(killer);
    if (st.oomCode) g.append(text(jx + jw / 2, jy + jh + 32, 'OOMKilled · exit 137', 'dx-errt dx-mono', 0, 'middle'));

    }
    // ── CPU tape ──
    if (!cpuOn) return;
    const tx = memOn ? (v.narrow ? 20 : 330) : (v.narrow ? 30 : 60), ty = memOn && v.narrow ? 440 : 56, tw = memOn ? (v.narrow ? 340 : 430) : (v.narrow ? 330 : 620);
    const cpuPale = st.part === 'mem';
    const threads = Number(P.threads);
    const c = cpuRun(threads, Number(P.quota));
    const periods = 3;
    const ms = (x: number) => tx + (x / (periods * PERIOD_MS)) * tw;
    const laneH = 16;
    const tape = el('tape', self, cpuPale ? 'pale' : '', rect(tx - 4, ty - 4, tw + 8, 8 * (laneH + 4) + 8, 'box', 4),
      text(tx + tw / 2, ty - 26, t(bi('Процессор группы: лента по 100 мс', 'CPU of the group: tape in 100 ms periods')), 'dx-big', 0, 'middle'));
    g.append(tape);
    if (st.part !== 'nb') {
      for (let k = 0; k <= periods; k++) {
        tape.append(line([ms(k * PERIOD_MS), ty - 8], [ms(k * PERIOD_MS), ty + 8 * (laneH + 4) + 6], 'wire-dash'));
        tape.append(text(ms(k * PERIOD_MS), ty + 8 * (laneH + 4) + 20, `${k * PERIOD_MS}`, 'dx-small dx-muted', 0, 'middle'));
      }
      tape.append(text(tx + tw, ty + 8 * (laneH + 4) + 34, t(bi('мс', 'ms')), 'dx-small dx-muted', 0, 'end'));
      const shown = st.cpuShown === 'none' ? [] : st.cpuShown === 'first' ? c.slices.slice(0, 1) : c.slices;
      for (let i = 0; i < 8; i++) {
        const y = ty + i * (laneH + 4);
        if (i >= threads) { tape.append(rect(tx, y, tw, laneH, 'fill-idle', 2)); continue; }
        tape.append(text(tx - 8, y + 12, `t${i + 1}`, 'dx-small dx-muted', 0, 'end'));
        for (const sl of shown) {
          const x0 = ms(sl.period * PERIOD_MS);
          const run = s('rect', { x: x0, y, width: Math.max(1.5, ms(sl.runMs) - tx), height: laneH, class: 'fill-ok' });
          if (v.animate) run.classList.add('dx-fade');
          tape.append(run);
          if (sl.throttledMs > 0) tape.append(s('rect', { x: x0 + ms(sl.runMs) - tx, y, width: ms(sl.throttledMs) - tx, height: laneH, class: 'hatch' }));
        }
      }
      if (st.cpuShown !== 'none') {
        const first = c.slices[0];
        const qx = ms(first.runMs);
        g.append(el('quota', self, '', line([qx, ty - 10], [qx, ty + 8 * (laneH + 4)], 'line-max'),
          text(qx + 4, ty - 8, c.throttled ? t(fmt(bi('квота кончилась: {r} мс', 'quota spent: {r} ms'), { r: nf(first.runMs, 2) })) : t(fmt(bi('работа: {r} мс', 'work: {r} ms'), { r: nf(first.runMs, 2) })), 'dx-small dx-errt')));
      } else {
        g.append(el('quota', self, cpuPale ? 'pale' : '', text(tx, ty + 8 * (laneH + 4) + 52, `cpu.max = ${Number(P.quota) * 1000} 100000`, 'dx-mono dx-small')));
      }
      if (st.cpuShown === 'all') {
        const lx = Math.min(ms(c.latencyMs), tx + tw);
        g.append(el('latency', self, '', line([tx, ty + 8 * (laneH + 4) + 44], [lx, ty + 8 * (laneH + 4) + 44], 'wire'),
          s('circle', { cx: lx, cy: ty + 8 * (laneH + 4) + 44, r: 4, class: 'fill-err' }),
          text(tx, ty + 8 * (laneH + 4) + 62, t(fmt(bi('ответ через {l} мс, без квоты было бы {f} мс', 'answer after {l} ms; {f} ms without the quota'), { l: nf(c.latencyMs, 1), f: nf(c.freeLatencyMs, 1) })), 'dx-small'),
          text(tx, ty + 8 * (laneH + 4) + 78, t(fmt(bi('средняя загрузка за секунду: {p} % одного ядра', 'average load over a second: {p} % of one core'), { p: Math.round(WORK_MS / 10) })), 'dx-small dx-muted')));
      }
    } else {
      // Neighbour: eight cores split by weight.
      const w = Number(P.nbWeight);
      const share = P.nbBusy ? 100 / (100 + w) : 1;
      const cw = tw / CORES;
      g.append(text(tx, ty + 12, t(bi('Восемь ядер машины, квота снята', 'Eight cores of the machine, no quota')), 'dx-small dx-muted'));
      for (let i = 0; i < CORES; i++) tape.append(rect(tx + i * cw + 2, ty + 24, cw - 4, 70, 'box', 3));
      const ours = rect(tx, ty + 104, tw * share, 26, 'fill-ok', 3);
      g.append(el('weights', self, '', ours, text(tx + 6, ty + 122, `lab · weight 100 · ${Math.round(share * 100)}%`, 'dx-small dx-white dx-mono')));
      if (P.nbBusy) g.append(el('neighbour', self, '', rect(tx + tw * share, ty + 104, tw * (1 - share), 26, 'fill-warn', 3),
        text(tx + tw - 6, ty + 150, `other · weight ${w} · ${Math.round((1 - share) * 100)}%`, 'dx-small dx-mono', 0, 'end')));
      else g.append(el('neighbour', self, 'pale', text(tx + tw - 6, ty + 150, t(bi('сосед простаивает', 'the neighbour is idle')), 'dx-small dx-muted', 0, 'end')));
      const lat = nbLatency(Number(P.threads), share), free = nbLatency(Number(P.threads), 1);
      g.append(el('latency', self, '', text(tx, ty + 174, t(P.nbBusy
        ? fmt(bi('ответ через {l} мс, без соседа было бы {f} мс', 'answer after {l} ms; {f} ms with an idle neighbour'), { l: nf(lat, 1), f: nf(free, 1) })
        : fmt(bi('ответ через {l} мс', 'answer after {l} ms'), { l: nf(lat, 1) })), 'dx-small')));
    }
  },
  below(f, p) {
    const st = f.state;
    const c = cpuRun(Number(p.threads), Number(p.quota));
    const showCpu = st.part !== 'mem' && st.cpuShown !== 'none';
    const shownSlices = st.cpuShown === 'first' ? c.slices.slice(0, 1) : st.cpuShown === 'all' ? c.slices : [];
    const thr = shownSlices.filter((x) => x.throttledMs > 0);
    const file = (name: string, body: string, cls = '') => h(`div.dx-file${cls ? '.' + cls : ''}`, {}, h('b', {}, name), body);
    const ev = st.events;
    const memFiles = parts.includes('mem'), cpuFiles = parts.includes('cpu');
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Файлы группы /sys/fs/cgroup/lab', 'Files of the group /sys/fs/cgroup/lab'))),
      h('div.dx-files', {},
        ...(memFiles ? [file('memory.current', String(Math.round(st.current * 1048576)), st.part === 'mem' ? 'hot' : ''),
        file('memory.high', Number(p.high) >= Number(p.max) ? 'max' : String(Number(p.high) * 1048576)),
        file('memory.max', String(Number(p.max) * 1048576)),
        file('memory.events', `low 0\nhigh ${ev.high}\nmax ${ev.max}\noom ${ev.oom}\noom_kill ${ev.oom_kill}`, ev.oom_kill ? 'bad' : ev.high ? 'hot' : ''),
        ] : []),
        ...(cpuFiles ? [file('cpu.max', st.quotaGone ? 'max 100000' : `${Number(p.quota) * 1000} 100000`),
        file('cpu.stat', showCpu
          ? `usage_usec ${Math.round(shownSlices.reduce((n, x) => n + x.cpuMs, 0) * 1000)}\nnr_periods ${shownSlices.length}\nnr_throttled ${thr.length}\nthrottled_usec ${Math.round(thr.reduce((n, x) => n + x.throttledMs, 0) * 1000)}`
          : 'usage_usec 0\nnr_periods 0\nnr_throttled 0\nthrottled_usec 0', thr.length ? 'bad' : ''),
        file('cpu.weight', '100', st.part === 'nb' ? 'hot' : '')] : [])));
  },
  delta(_prev, next, c, _p0, p1) {
    if (c.kind !== 'param') return null;
    if (['want', 'high', 'max'].includes(c.id)) {
      const kill = next.some((f) => f.id === 'mem-kill');
      const high = next.some((f) => f.id === 'mem-high');
      return kill
        ? bi('Теперь группе нужно больше, чем memory.max, и в конце памяти ядро вызывает OOM killer.', 'Now the group needs more than memory.max, and at the end of the memory part the kernel calls the OOM killer.')
        : high
          ? bi('Теперь группа переходит memory.high, но не доходит до memory.max: ядро её замедляет, но никого не завершает.', 'Now the group passes memory.high but not memory.max: the kernel slows it down but ends nobody.')
          : bi('Теперь вся память группы помещается ниже обеих отметок, и ядро её не ограничивает.', 'Now all memory of the group fits below both marks, and the kernel does not limit it.');
    }
    if (c.id === 'threads' || c.id === 'quota') {
      const r = cpuRun(Number(p1.threads), Number(p1.quota));
      return r.throttled
        ? fmt(bi('Теперь квота кончается через {r} мс реального времени, и ответ готов через {l} мс.', 'Now the quota runs out after {r} ms of wall time, and the answer is ready after {l} ms.'), { r: nf(r.runMs, 2), l: nf(r.latencyMs, 1) })
        : fmt(bi('Теперь квоты хватает на весь запрос, и ответ готов через {l} мс без остановок.', 'Now the quota covers the whole request, and the answer is ready after {l} ms with no stops.'), { l: nf(r.latencyMs, 1) });
    }
    return null;
  },
  };
  return self;
}

export const budgetScene = makeBudget('deep.budget', ['mem', 'cpu', 'nb'],
  bi('Бюджет контрольной группы: память и процессор', 'The budget of a cgroup: memory and CPU'),
  bi('Слева сосуд памяти группы с отметками memory.high (жёлтая) и memory.max (красная), справа лента процессорного времени по периодам в 100 мс. Красная штриховка на ленте показывает время, когда ядро держит группу остановленной. Под схемой те же файлы, которые вы прочитаете в терминале.',
    'On the left is the memory jar of the group with the memory.high (yellow) and memory.max (red) marks; on the right is the CPU tape in 100 ms periods. Red hatching on the tape is the time the kernel keeps the group stopped. Under the drawing are the same files you will read in the terminal.'));

export const budgetMemScene = makeBudget('deep.budget-mem', ['mem'],
  bi('Память контрольной группы: memory.high, memory.max и OOM killer', 'Memory of a cgroup: memory.high, memory.max and the OOM killer'),
  bi('Сосуд памяти группы с отметками memory.high (жёлтая) и memory.max (красная). Процессы группы — блоки, которые растут вместе с занятой памятью. Под схемой те же файлы, которые вы прочитаете в терминале.',
    'The memory jar of the group with the memory.high (yellow) and memory.max (red) marks. The processes of the group are blocks that grow with the memory they use. Under the drawing are the same files you will read in the terminal.'));

export const budgetCpuScene = makeBudget('deep.budget-cpu', ['cpu', 'nb'],
  bi('Процессор контрольной группы: квота cpu.max и вес cpu.weight', 'CPU of a cgroup: the cpu.max quota and the cpu.weight weight'),
  bi('Лента процессорного времени по периодам в 100 мс, по дорожке на каждый поток. Зелёным поток работает, красной штриховкой ядро держит группу остановленной до конца периода. В конце квоту снимают, и группа делит машину с соседом по весам.',
    'The CPU time tape in 100 ms periods, one lane per thread. Green means the thread runs; red hatching means the kernel keeps the group stopped until the end of the period. At the end the quota is removed, and the group shares the machine with a neighbour by weight.'));

