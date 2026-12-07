// deep.pressure — a node runs short of memory. One node as a tall memory jar
// (4 GiB) with the eviction threshold memory.available < 100Mi at the top;
// pods are layers inside: each shows its real usage (the fill) and its
// request (a dashed ruler beside it). A hog grows; the free memory falls under
// the threshold; the node gets MemoryPressure and the memory-pressure taint;
// kubelet ranks the pods (exceeds its request? priority, usage above the
// request) and evicts the first with the real message; memory recovers, and
// the replacement waits Pending behind the taint until the condition clears.
// With a memory limit on the hog the kernel's OOM killer ends it inside its
// own cgroup and the node never comes under pressure (module 1's contrast).

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { el, line, rect, text, type Frame, type Knob, type Params, type Scene } from '../../explainers/kit';

export const CAP = 4096;
export const SYS = 300;
export const THRESH = 100;
export const HOG_LIMIT = 768;
/** How far past the threshold usage gets before kubelet's next check notices it. */
const LAG = 60;

export type Name = 'db' | 'web' | 'cache' | 'report' | 'hog';
export interface MPod { name: Name; req: number; lim: number; use: number; prio: number; qos: 'Guaranteed' | 'Burstable' | 'BestEffort' }
export interface Row { name: Name; exceeds: boolean; prio: number; over: number }

export interface PState {
  pods: MPod[];
  stage: 'start' | 'qos' | 'lines' | 'grow' | 'cross' | 'cond' | 'rank' | 'evict' | 'recover' | 'pending' | 'untaint' | 'oom-own' | 'restart' | 'sys-oom' | 'calm';
  pressure: boolean;
  taint: boolean;
  evicted: Name | null;
  rows: Row[] | null;
  replacement: 'none' | 'pending' | 'running';
  restarts: number;
  /** The process the kernel's OOM killer ended. */
  killed: Name | null;
  limit: boolean;
  /** kubelet's message in the evicted pod's status. */
  message: string | null;
  thresholdOn: boolean;
}

const qosOf = (req: number, lim: number, guaranteed: boolean) => (guaranteed ? 'Guaranteed' : req || lim ? 'Burstable' : 'BestEffort') as MPod['qos'];

export function podsFor(p: Params, broken: Set<string>): MPod[] {
  const noreq = broken.has('noreq');
  const limit = !!p.limit && !noreq;
  const pod = (name: Name, req: number, lim: number, use: number, prio = 0, g = false): MPod =>
    noreq ? { name, req: 0, lim: 0, use, prio, qos: 'BestEffort' } : { name, req, lim, use, prio, qos: qosOf(req, lim, g) };
  return [
    pod('db', 1024, 1024, 900, 0, true),
    pod('web', 512, 1024, 400),
    pod('cache', Number(p.cacheReq), 0, 900),
    pod('report', 0, 0, 300, Number(p.reportPrio)),
    pod('hog', 512, limit ? HOG_LIMIT : 0, 200),
  ];
}

export const used = (ps: MPod[]) => SYS + ps.reduce((n, x) => n + x.use, 0);
export const available = (ps: MPod[]) => CAP - used(ps);

/** kubelet's order for memory eviction: usage above the request first, then lower priority, then more usage above the request. */
export function rank(ps: MPod[]): Row[] {
  return ps.map((x) => ({ name: x.name, exceeds: x.use > x.req, prio: x.prio, over: x.use - x.req }))
    .sort((a, b) => Number(b.exceeds) - Number(a.exceeds) || a.prio - b.prio || b.over - a.over);
}

/** oom_score_adj kubelet sets per QoS class. */
export function oomAdj(x: MPod): number {
  if (x.qos === 'Guaranteed') return -997;
  if (x.qos === 'BestEffort') return 1000;
  return Math.min(999, Math.max(2, Math.round(1000 - (1000 * x.req) / CAP)));
}

/** The process the kernel's own OOM killer picks: memory plus oom_score_adj scaled to the machine. */
export function kernelVictim(ps: MPod[]): MPod {
  return [...ps].sort((a, b) => (b.use + (oomAdj(b) * CAP) / 1000) - (a.use + (oomAdj(a) * CAP) / 1000))[0];
}

const PROC: Record<Name, string> = { db: 'postgres', web: 'nginx', cache: 'redis-server', report: 'python3', hog: 'hog' };
const PID: Record<Name, number> = { db: 2214, web: 3105, cache: 3377, report: 4120, hog: 23817 };

export function evictionMessage(x: MPod, avail: number): string {
  return `The node was low on resource: memory. Threshold quantity: ${THRESH}Mi, available: ${avail * 1024}Ki. Container ${x.name} was using ${x.use * 1024}Ki, request is ${x.req ? `${x.req}Mi` : '0'}, has larger consumption of memory.`;
}

export function run(p: Params, broken: Set<string>): Frame<PState>[] {
  const frames: Frame<PState>[] = [];
  const size = Number(p.hog);
  const limit = !!p.limit && !broken.has('noreq');
  let st: PState = { pods: podsFor(p, broken), stage: 'start', pressure: false, taint: false, evicted: null, rows: null, replacement: 'none', restarts: 0, killed: null, limit, message: null, thresholdOn: !broken.has('nothreshold') };
  const push = (id: PState['stage'], caption: Bi, focus: string, patch: Partial<PState>, stop?: Frame<PState>['stop']) => {
    st = { ...st, ...patch, stage: id };
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };
  const withHog = (mb: number) => st.pods.map((x) => (x.name === 'hog' ? { ...x, use: mb } : x));
  const hogPod = () => st.pods.find((x) => x.name === 'hog')!;

  push('start', bi(
    'Это память одного узла, 4 ГиБ. Снизу её занимает система, выше слоями лежат поды, и высота слоя равна тому, сколько памяти под занимает на самом деле. Пунктир слева от слоя показывает, сколько памяти под попросил (requests).',
    'This is the memory of one node, 4 GiB. The system takes the bottom, pods lie above it in layers, and a layer’s height is the memory the pod really uses. The dashed ruler left of a layer shows how much memory the pod asked for (requests).'), 'jar', {});
  push('qos', broken.has('noreq')
    ? bi('Ни один под не задал requests и limits, поэтому все они попадают в класс BestEffort. Kubernetes больше не может отличить важную базу данных от отчёта: для него все поды одинаково незащищены.', 'No pod sets requests or limits, so all of them fall into the BestEffort class. Kubernetes can no longer tell the important database from the report: to it every pod is equally unprotected.')
    : bi('По requests и limits Kubernetes делит поды на три класса. У db запрос равен пределу, это Guaranteed. У web, cache и hog есть запрос, это Burstable. Отчёт report ничего не попросил, это BestEffort.', 'Kubernetes sorts pods into three classes by requests and limits. db has its request equal to its limit, so it is Guaranteed. web, cache and hog have a request, so they are Burstable. The report asked for nothing, so it is BestEffort.'), 'pod-db', {});
  push('lines', broken.has('nothreshold')
    ? bi('Обычно вверху сосуда стоит красная черта порога выселения, но на этом узле порог выключен: kubelet не будет освобождать память заранее. Справа видно, что узел пока в порядке.', 'Normally a red threshold line stands at the top of the jar, but on this node the eviction threshold is off: kubelet will not free memory in advance. On the right you can see the node is fine for now.')
    : bi('Красная черта вверху отмечает порог выселения: kubelet следит, чтобы свободными оставались хотя бы 100 МиБ. Справа состояние узла, каким его видят планировщик и команда kubectl describe node.', 'The red line at the top is the eviction threshold: kubelet makes sure at least 100 MiB stay free. On the right is the node’s state as the scheduler and kubectl describe node see it.'), 'line-thresh', {});

  const other = used(st.pods) - hogPod().use;
  if (limit && size > HOG_LIMIT) {
    push('grow', bi('Под hog запрашивает всё больше памяти и доходит до своего предела limits.memory, 768 МиБ. Узлу до порога ещё далеко.', 'The hog pod keeps asking for more memory and reaches its own limits.memory, 768 MiB. The node is still far from the threshold.'), 'pod-hog', { pods: withHog(HOG_LIMIT) });
    push('oom-own', bi('Предел hog записан в memory.max его контрольной группы. Ядро запускает OOM killer внутри этой группы и завершает процесс hog. Остальных подов это не касается, и узел так и не узнаёт нехватки памяти.', 'The hog limit is written into memory.max of its control group. The kernel runs the OOM killer inside that group and ends the hog process. The other pods are untouched, and the node never runs short of memory.'), 'oom', { pods: withHog(0), killed: 'hog' });
    push('restart', bi('kubelet перезапускает контейнер на том же месте, и в статусе пода видны причина OOMKilled, код выхода 137 и счётчик RESTARTS, равный 1. Под не выселен и остался на том же узле. Если hog снова дорастёт до предела, перезапуски пойдут с растущей паузой (CrashLoopBackOff).', 'kubelet restarts the container in place: status OOMKilled, exit code 137, RESTARTS 1. The pod is not evicted and has not moved. If hog grows to its limit again, restarts come with a growing pause (CrashLoopBackOff).'), 'pod-hog', { pods: withHog(200), restarts: 1, killed: null });
    return frames;
  }
  const cross = CAP - THRESH - other;
  const nothreshold = broken.has('nothreshold');
  if (nothreshold ? other + size <= CAP : size <= cross) {
    push('grow', fmt(bi('Под hog дорастает до {mb} МиБ. Свободными остаются {free} МиБ, это выше порога, поэтому kubelet ничего не делает.', 'The hog pod grows to {mb} MiB. {free} MiB stay free, above the threshold, so kubelet does nothing.'), { mb: size, free: CAP - other - size }), 'pod-hog', { pods: withHog(size) });
    push('calm', bi('Памяти узлу хватает. Увеличьте размер hog, и свободная память опустится ниже порога.', 'The node has enough memory. Make hog larger, and the free memory drops below the threshold.'), 'jar', {});
    return frames;
  }
  if (nothreshold) {
    push('grow', bi('Под hog растёт, свободная память тает, а kubelet ничего не делает, потому что порог выселения выключен.', 'The hog pod grows, free memory melts away, and kubelet stays silent, because the eviction threshold is off.'), 'pod-hog', { pods: withHog(CAP - other) });
    const v = kernelVictim(st.pods);
    const adj = oomAdj(v);
    push('sys-oom', fmt(bi('Память узла кончилась совсем. Ядро запускает свой OOM killer для всей машины, и тот выбирает процесс по oom_score, а не по правилам kubelet. Жертвой становится {name}.', 'The node’s memory is gone. The kernel runs its OOM killer for the whole machine, and it picks a process by oom_score, not by kubelet’s rules. The victim is {name}.'), { name: v.name }), 'oom',
      { pods: st.pods.map((x) => (x.name === v.name ? { ...x, use: 0 } : x)), killed: v.name },
      { tool: `$ dmesg | grep -i "out of memory"\nOut of memory: Killed process ${PID[v.name]} (${PROC[v.name]}) total-vm:${(v.use + 120) * 1024}kB, anon-rss:${v.use * 1024}kB, file-rss:2048kB, shmem-rss:0kB, UID:0 pgtables:${Math.round(v.use * 2.1)}kB oom_score_adj:${adj}`,
        note: bi('Строка из журнала ядра значит, что память кончилась у всей машины. Ядро выбирает процесс по размеру и поправке oom_score_adj, которую kubelet ставит по классу QoS, и может завершить не виновника. Пока ядро ищет жертву, узел может надолго замереть.', 'This kernel log line means the whole machine ran out of memory. The kernel picks a process by size and the oom_score_adj kubelet sets by QoS class, and it may end someone other than the culprit. While the kernel hunts for a victim, the node can freeze for a long time.') });
    return frames;
  }
  const seen = Math.min(size, cross + LAG);
  push('grow', fmt(bi('Под hog запрашивает всё больше памяти, и его слой растёт. Свободная память узла опускается к порогу.', 'The hog pod keeps asking for memory, and its layer grows. The node’s free memory sinks towards the threshold.'), {}), 'pod-hog', { pods: withHog(cross - 20) });
  push('cross', fmt(bi('При очередной проверке kubelet видит, что свободно только {free} МиБ, меньше порога в 100 МиБ. Значит, пора освобождать память, пока она не кончилась совсем.', 'At its next check kubelet sees only {free} MiB free, below the 100 MiB threshold. So it is time to free memory before it runs out completely.'), { free: CAP - other - seen }), 'kubelet', { pods: withHog(seen) });
  push('cond', bi('kubelet ставит узлу условие MemoryPressure=True, а контроллер узлов ставит запрет (taint) node.kubernetes.io/memory-pressure:NoSchedule. Теперь планировщик не поставит сюда новые поды, кроме подов с исключением для этого запрета.', 'kubelet sets the node condition MemoryPressure=True, and the node controller adds the taint node.kubernetes.io/memory-pressure:NoSchedule. Now the scheduler places no new pods here except those that tolerate it.'), 'cond', { pressure: true, taint: true });
  const rows = rank(st.pods);
  push('rank', fmt(bi('kubelet выстраивает поды в очередь на выселение. Сначала идут те, кто занимает больше своего запроса, среди них первым тот, у кого ниже приоритет, а при равном приоритете тот, кто сильнее превысил запрос. Первым в очереди стоит {first}.', 'kubelet lines the pods up for eviction. First come those using more than their request; among them the lowest priority goes first, and at equal priority the one furthest over its request. First in line is {first}.'), { first: rows[0].name }), 'kubelet', { rows });
  const victim = st.pods.find((x) => x.name === rows[0].name)!;
  const avail = CAP - other - seen;
  const msg = evictionMessage(victim, avail);
  const noreq = broken.has('noreq');
  push('evict', fmt(bi('kubelet выселяет под {name}: останавливает его контейнеры без срока на завершение и ставит поду статус Failed с причиной Evicted. Бюджет перебоев kubelet при этом не проверяет.', 'kubelet evicts pod {name}: it stops its containers with no grace period and marks the pod Failed with reason Evicted. No disruption budget is consulted here.'), { name: victim.name }), `pod-${victim.name}`,
    { pods: st.pods.map((x) => (x.name === victim.name ? { ...x, use: 0 } : x)), evicted: victim.name, message: msg },
    noreq ? { tool: `$ kubectl describe pod ${victim.name}\n  Status:  Failed\n  Reason:  Evicted\n  Message: ${msg}`, note: bi('Без requests все поды стали BestEffort и все превышают свой нулевой запрос, поэтому kubelet выбирает только по приоритету и по размеру. База данных db теперь ничем не защищена и стоит в очереди сразу за самым большим подом.', 'Without requests every pod is BestEffort and every one exceeds its zero request, so kubelet chooses only by priority and size. The db database is no longer protected and stands in line right after the largest pod.') } : undefined);
  if (noreq) return frames;
  push('recover', fmt(bi('Память освободилась, свободно уже {free} МиБ. В статусе пода осталось сообщение kubelet, его видно под схемой.', 'Memory is free again: {free} MiB now. The pod status keeps kubelet’s message; it is under the drawing.'), { free: CAP - (used(st.pods)) }), 'jar', {});
  push('pending', fmt(bi('Контроллер пода {name} создаёт замену, но узел всё ещё закрыт запретом memory-pressure. Новый под ждёт в Pending, а условие MemoryPressure kubelet держит ещё 5 минут, чтобы оно не переключалось туда и обратно каждые несколько секунд.', 'The controller of {name} creates a replacement, but the node still carries the memory-pressure taint. The new pod waits in Pending, and kubelet keeps MemoryPressure for 5 more minutes so the node does not flap.'), { name: victim.name }), 'replacement', { replacement: 'pending' });
  push('untaint', bi('Через 5 минут без нехватки памяти kubelet снимает условие MemoryPressure, запрет снимается, и планировщик ставит новый под на узел.', 'After 5 minutes without a shortage kubelet clears MemoryPressure, the taint goes away, and the scheduler places the new pod on the node.'), 'replacement', { pressure: false, taint: false, replacement: 'running' });
  return frames;
}

// ── scene ─────────────────────────────────────────────────────────────────

const HOG = bi('Под hog', 'The hog pod');
const OTHERS = bi('Другие поды', 'The other pods');

const knobs: Knob[] = [
  { id: 'hog', label: bi('До какого размера растёт память hog', 'How large the hog’s memory grows'), kind: 'range', min: 400, max: 2000, step: 100, default: 1400, unit: bi('МиБ', 'MiB'), group: HOG },
  { id: 'limit', label: bi('У контейнера hog задан limits.memory 768Mi', 'The hog container has limits.memory 768Mi'), kind: 'toggle', default: false, group: HOG },
  { id: 'cacheReq', label: bi('Сколько памяти просит cache (requests.memory)', 'Memory cache asks for (requests.memory)'), kind: 'range', min: 128, max: 1024, step: 128, default: 256, unit: bi('МиБ', 'MiB'), group: OTHERS },
  { id: 'reportPrio', label: bi('Приоритет пода report (у остальных 0)', 'Priority of the report pod (the others have 0)'), kind: 'range', min: 0, max: 1000, step: 100, default: 0, group: OTHERS },
];

const podCard = (name: Name, what: Bi) => ({ title: bi(`Под ${name}`, `The ${name} pod`), what, who: bi('Его создаёт свой контроллер (Deployment или StatefulSet), а память в контрольной группе пода считает ядро.', 'Its controller (a Deployment or StatefulSet) creates it; the kernel counts its memory in the pod’s control group.'), see: `kubectl top pod ${name}` });

const COLORS: Record<Name, string> = { db: 'x4-db', web: 'x4-web', cache: 'x4-cache', report: 'x4-report', hog: 'x4-hog' };

export const pressureScene: Scene<PState> = {
  id: 'deep.pressure',
  title: bi('Кого выселит kubelet, когда узлу не хватает памяти', 'Whom the kubelet evicts when a node runs short of memory'),
  summary: bi(
    'Высокий сосуд изображает память одного узла. Слои внутри изображают поды: высота слоя равна памяти, которую под занимает, а пунктирная линейка слева от слоя показывает его запрос (requests). Красная черта вверху отмечает порог выселения. Справа состояние узла и замена выселенного пода, под схемой очередь kubelet на выселение.',
    'The tall jar is the memory of one node. The layers inside are pods: a layer’s height is the memory the pod uses, and the dashed ruler left of it shows its request. The red line at the top is the eviction threshold. On the right is the node’s state and the replacement of the evicted pod; under the drawing is kubelet’s eviction queue.'),
  legend: [
    { cls: 'sw-x4-db', text: bi('db, класс Guaranteed', 'db, Guaranteed class') },
    { cls: 'sw-x4-web', text: bi('web, класс Burstable, укладывается в запрос', 'web, Burstable, within its request') },
    { cls: 'sw-x4-cache', text: bi('cache, класс Burstable, сверх запроса', 'cache, Burstable, above its request') },
    { cls: 'sw-x4-report', text: bi('report, класс BestEffort', 'report, BestEffort class') },
    { cls: 'sw-x4-hog', text: bi('hog, растущий под', 'hog, the growing pod') },
    { cls: 'sw-x4-req', text: bi('запрос пода (requests.memory)', 'the pod’s request (requests.memory)') },
  ],
  knobs,
  breaks: [
    { id: 'noreq', label: bi('У всех подов нет requests', 'No pod has requests') },
    { id: 'nothreshold', label: bi('Порог выселения kubelet выключен', 'kubelet’s eviction threshold is off') },
  ],
  asks: [{
    id: 'first',
    prompt: bi('Свободной памяти меньше 100 МиБ. db занимает 900 МиБ при запросе 1024, web 400 при запросе 512, cache 900 при запросе 256, report 300 без запроса, hog 1256 при запросе 512. Приоритет у всех подов одинаковый. Какой под kubelet выселит первым?', 'Less than 100 MiB is free. db uses 900 MiB with a 1024 request, web 400 with 512, cache 900 with 256, report 300 with no request, hog 1256 with 512. All pods have the same priority. Which pod does kubelet evict first?'),
    options: [
      { id: 'report', text: bi('report, потому что у него класс BestEffort', 'report, because it is BestEffort') },
      { id: 'hog', text: bi('hog, потому что он сильнее всех превысил запрос', 'hog, because it is furthest over its request') },
      { id: 'cache', text: bi('cache, потому что он превысил запрос больше чем втрое', 'cache, because it is over three times its request') },
      { id: 'db', text: bi('db, потому что он занимает больше всех из старых подов', 'db, because it is the largest of the older pods') },
      { id: 'web', text: bi('web, потому что у него самый маленький запрос', 'web, because it has the smallest request') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'rank' && Number(p.cacheReq) === 256 && Number(p.reportPrio) === 0 && Number(p.hog) >= 1300 && !p.limit,
    resolve: (f) => f.find((x) => x.id === 'rank')!.state.rows![0].name,
    why: bi('Класс QoS сам по себе очередь не задаёт. kubelet сначала смотрит, кто превысил свой запрос, и таких подов три, это cache, report и hog. Приоритеты равны, поэтому решает, насколько каждый превысил запрос: hog на 744 МиБ, cache на 644, report на 300.', 'The QoS class alone does not set the order. kubelet looks at who exceeds its request: cache, report and hog do. Priorities are equal, so what decides is how far each is over: hog by 744 MiB, cache by 644, report by 300.'),
  }],
  cards: {
    jar: { title: bi('Память узла worker-1', 'The memory of node worker-1'), what: bi('Вся память машины, 4 ГиБ. Свободную память kubelet читает как memory.available и сравнивает с порогом.', 'All of the machine’s memory, 4 GiB. kubelet reads the free part as memory.available and compares it with the threshold.'), who: bi('Память раздаёт ядро; kubelet проверяет её каждые 10 секунд.', 'The kernel hands memory out; kubelet checks it every 10 seconds.'), see: 'kubectl describe node worker-1 | grep -A6 Conditions' },
    sys: { title: bi('Система и kubelet', 'The system and kubelet'), what: bi('Память операционной системы, kubelet и контейнерной среды. Её заранее вычитают из того, что узел отдаёт подам (allocatable).', 'Memory of the operating system, kubelet and the container runtime. It is subtracted in advance from what the node gives to pods (allocatable).'), who: bi('Размер задают настройки kubelet systemReserved и kubeReserved.', 'kubelet’s systemReserved and kubeReserved settings set its size.'), see: 'kubectl get node worker-1 -o jsonpath={.status.allocatable.memory}' },
    'pod-db': podCard('db', bi('База данных, у которой запрос равен пределу (1024 МиБ), поэтому её класс Guaranteed. Она занимает 900 МиБ, меньше запроса, поэтому в очереди на выселение стоит последней.', 'A database with request equal to its limit (1024 MiB): Guaranteed. It uses 900 MiB, below its request, so it is last in the eviction queue.')),
    'pod-web': podCard('web', bi('Веб-сервер класса Burstable: просит 512 МиБ, занимает 400. Пока под укладывается в запрос, kubelet выселяет его только после всех нарушителей.', 'A Burstable web server: asks for 512 MiB, uses 400. While it stays within its request, kubelet evicts it only after all the offenders.')),
    'pod-cache': podCard('cache', bi('Кэш класса Burstable: занимает 900 МиБ при небольшом запросе, поэтому стоит в очереди на выселение среди первых.', 'A Burstable cache: uses 900 MiB with a small request, so it is near the front of the eviction queue.')),
    'pod-report': podCard('report', bi('Отчёт без requests и limits, класс BestEffort. Любое его потребление считается превышением запроса.', 'A report without requests or limits, BestEffort. Any memory it uses counts as exceeding its request.')),
    'pod-hog': podCard('hog', bi('Под, чья память растёт без остановки, например из-за утечки. Просит 512 МиБ.', 'A pod whose memory keeps growing, for example through a leak. It asks for 512 MiB.')),
    request: { title: bi('Запрос памяти (requests.memory)', 'Memory request (requests.memory)'), what: bi('Сколько памяти под попросил. Планировщик раскладывает поды по запросам, а kubelet при нехватке выселяет сначала тех, кто занял больше запроса.', 'How much memory the pod asked for. The scheduler places pods by requests, and in a shortage kubelet first evicts those using more than their request.'), who: bi('Автор описания пода, раздел resources.', 'The author of the pod spec, in the resources section.'), see: 'kubectl get pod cache -o jsonpath={.spec.containers[0].resources}' },
    'line-thresh': { title: bi('Порог выселения', 'The eviction threshold'), what: bi('Настройка kubelet evictionHard: memory.available<100Mi. Когда свободной памяти меньше, kubelet выселяет поды, не дожидаясь, пока память кончится и вмешается ядро.', 'kubelet’s evictionHard: memory.available<100Mi. When less memory is free, kubelet evicts pods without waiting for memory to run out and the kernel to step in.'), who: bi('Администратор в конфигурации kubelet; 100Mi стоит по умолчанию.', 'An administrator in the kubelet configuration; 100Mi is the default.'), see: 'kubectl get --raw /api/v1/nodes/worker-1/proxy/configz' },
    alloc: { title: 'allocatable', what: bi('Память, которую узел отдаёт подам по запросам: всё, кроме системной части и порога выселения.', 'The memory the node gives to pods by requests: everything except the system share and the eviction threshold.'), who: bi('Считает kubelet и сообщает в статусе узла.', 'kubelet computes it and reports it in the node status.'), see: 'kubectl describe node worker-1 | grep -A6 Allocatable' },
    limit: { title: 'limits.memory 768Mi', what: bi('Предел памяти контейнера hog. kubelet записывает его в memory.max контрольной группы, и при достижении предела ядро завершает процесс внутри этой группы.', 'The memory limit of the hog container. kubelet writes it into memory.max of the control group, and at the limit the kernel ends the process inside that group.'), who: bi('Автор описания пода.', 'The author of the pod spec.'), see: 'cat /sys/fs/cgroup/kubepods.slice/kubepods-burstable.slice/*/memory.max' },
    kubelet: { title: 'kubelet', what: bi('Агент узла. Каждые 10 секунд он сравнивает свободную память с порогом и при нехватке выселяет поды по своей очереди.', 'The node agent. Every 10 seconds it compares free memory with the threshold and, in a shortage, evicts pods in its order.'), who: bi('Служба systemd на каждом узле.', 'A systemd service on every node.'), see: 'journalctl -u kubelet | grep -i evict' },
    cond: { title: 'MemoryPressure', what: bi('Условие узла MemoryPressure принимает значение True, когда свободной памяти меньше порога. Оно держится ещё 5 минут после того, как память освободилась (evictionPressureTransitionPeriod).', 'A node condition: True when free memory is below the threshold. It stays 5 more minutes after memory frees up (evictionPressureTransitionPeriod).'), who: bi('kubelet.', 'kubelet.'), see: 'kubectl get node worker-1 -o jsonpath={.status.conditions}' },
    taint: { title: 'node.kubernetes.io/memory-pressure:NoSchedule', what: bi('Запрет для планировщика ставить на узел новые поды, пока у него MemoryPressure.', 'Tells the scheduler not to put new pods on the node while it has MemoryPressure.'), who: bi('Контроллер узлов в kube-controller-manager по состоянию узла.', 'The node controller in kube-controller-manager, from the node condition.'), see: 'kubectl describe node worker-1 | grep Taints' },
    replacement: { title: bi('Замена выселенного пода', 'The replacement of the evicted pod'), what: bi('Новый под, которого контроллер создаёт вместо выселенного. Выселенный под остаётся в списке со статусом Failed, пока его не удалят.', 'A new pod the controller creates instead of the evicted one. The evicted pod stays in the list as Failed until it is deleted.'), who: bi('Deployment через свой ReplicaSet.', 'The Deployment, through its ReplicaSet.'), see: 'kubectl get pods --field-selector status.phase=Pending' },
    oom: { title: 'OOM killer', what: bi('Часть ядра, которая при полной нехватке памяти завершает процесс сигналом KILL. В контрольной группе с memory.max он выбирает только среди её процессов, а при нехватке на всей машине выбирает по oom_score среди всех.', 'The part of the kernel that ends a process with KILL when memory is fully exhausted. In a control group with memory.max it picks only among that group’s processes; when the whole machine is short it picks by oom_score among all of them.'), who: bi('Ядро вызывает его само.', 'The kernel calls it by itself.'), see: 'dmesg | grep -i "out of memory"' },
  },
  size: (narrow) => (narrow ? { w: 390, h: 720 } : { w: 760, h: 480 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const N = v.narrow;
    const jx = N ? 70 : 80, jy = N ? 30 : 30, jw = N ? 200 : 240, jh = N ? 400 : 420;
    const y = (mb: number) => jy + jh - (mb / CAP) * jh;
    g.append(el('jar', pressureScene, '', rect(jx, jy, jw, jh, 'box', 4), text(jx + jw / 2, jy - 10, t(bi('Память узла worker-1, 4 ГиБ', 'Memory of worker-1, 4 GiB')), 'dx-big', 0, 'middle')));
    g.append(el('sys', pressureScene, '', rect(jx + 4, y(SYS), jw - 8, y(0) - y(SYS) - 2, 'x4-sys', 2), text(jx + jw / 2, y(SYS / 2) + 4, t(bi('система и kubelet', 'system and kubelet')), 'dx-small', 0, 'middle')));
    let base = SYS;
    st.pods.forEach((p, i) => {
      const top = base + p.use;
      if (p.use > 0) {
        const layer = el(`pod-${p.name}`, pressureScene, '', rect(jx + 4, y(top), jw - 8, Math.max(2, y(base) - y(top) - 1), COLORS[p.name], 2));
        if (y(base) - y(top) >= 14) layer.append(text(jx + jw / 2, (y(base) + y(top)) / 2 + 4, `${p.name} · ${p.use} ${t(bi('МиБ', 'MiB'))}${N ? '' : ` · ${p.qos}`}`, 'dx-small', 0, 'middle'));
        g.append(layer);
      } else if (st.evicted === p.name || st.killed === p.name) {
        g.append(el(`pod-${p.name}`, pressureScene, 'dx-fade', text(jx + jw + 8, y(base) + 4, st.evicted === p.name ? t(bi(`${p.name} выселен`, `${p.name} evicted`)) : t(bi(`${p.name} завершён`, `${p.name} killed`)), 'dx-small dx-errt')));
      }
      if (p.req > 0) {
        const rx = jx - 12 - (i % 2) * 12;
        g.append(el('request', pressureScene, '', line([rx, y(base)], [rx, y(base + p.req)], 'x4-req'), line([rx - 4, y(base + p.req)], [rx + 4, y(base + p.req)], 'x4-req')));
      }
      if (p.name === 'hog' && st.limit) g.append(el('limit', pressureScene, '', line([jx + 4, y(base + HOG_LIMIT)], [jx + jw - 4, y(base + HOG_LIMIT)], 'line-high'), text(jx + jw - 8, y(base + HOG_LIMIT) - 4, 'limits.memory 768Mi', 'dx-small dx-mono', 0, 'end')));
      base = top;
    });
    {
      const ty = y(CAP - THRESH);
      const off = !st.thresholdOn;
      g.append(el('line-thresh', pressureScene, off ? 'pale' : '', line([jx - 6, ty], [jx + jw + 6, ty], off ? 'wire-dash' : 'line-max'),
        text(jx + jw + 10, ty + 4, off ? t(bi('порога нет', 'no threshold')) : t(bi('порог 100 МиБ', '100 MiB threshold')), off ? 'dx-small dx-muted' : 'dx-small dx-errt')));
      g.append(el('alloc', pressureScene, '', line([jx + jw + 8, y(SYS)], [jx + jw + 8, ty], 'wire-dash'), text(jx + jw + 12, (y(SYS) + ty) / 2 + 30, 'allocatable', 'dx-small dx-mono dx-muted')));
    }
    // the node's state
    const px = N ? 10 : 440, py = N ? 460 : 40, pw = N ? 370 : 310;
    const free = CAP - used(st.pods);
    g.append(el('kubelet', pressureScene, '', rect(px, py, pw, 48, 'box-proc', 6),
      text(px + 10, py + 20, 'kubelet', 'dx-mono dx-big'),
      text(px + 10, py + 38, t(fmt(bi('видит: свободно {f} МиБ', 'sees {f} MiB free'), { f: Math.max(0, free) })), free < THRESH ? 'dx-small dx-errt' : 'dx-small')));
    g.append(el('cond', pressureScene, '', rect(px, py + 58, pw, 36, st.pressure ? 'box-err' : 'box-ok', 6), text(px + 10, py + 81, `MemoryPressure=${st.pressure ? 'True' : 'False'}`, 'dx-mono')));
    g.append(el('taint', pressureScene, st.taint ? 'dx-pop' : 'pale', rect(px, py + 104, pw, 36, st.taint ? 'box-warn' : 'box', 6),
      text(px + 10, py + 127, st.taint ? (N ? 'memory-pressure:NoSchedule' : 'node.kubernetes.io/memory-pressure:NoSchedule') : t(bi('запрета нет', 'no taint')), 'dx-small dx-mono')));
    const rep = st.replacement;
    g.append(el('replacement', pressureScene, rep === 'none' ? 'pale' : '', rect(px, py + 150, pw, 40, rep === 'pending' ? 'box-err' : rep === 'running' ? 'box-ok' : 'box', 6),
      text(px + 10, py + 175, rep === 'none' ? t(bi('замены пока нет', 'no replacement yet')) : `${st.evicted}-new: ${rep === 'pending' ? 'Pending' : 'Running'}`, 'dx-small dx-mono')));
    if (st.killed || st.stage === 'restart') {
      g.append(el('oom', pressureScene, 'dx-pop', rect(px, py + 200, pw, 40, 'box-err', 6),
        text(px + 10, py + 225, st.stage === 'restart' ? 'hog: OOMKilled, exit 137, RESTARTS 1' : st.stage === 'sys-oom' ? t(bi(`OOM killer ядра: ${st.killed}`, `kernel OOM killer: ${st.killed}`)) : t(bi('OOM killer в группе hog', 'OOM killer in the hog group')), 'dx-small dx-mono')));
    }
  },
  below(f) {
    const st = f.state;
    const parts: HTMLElement[] = [];
    if (st.rows) {
      parts.push(h('h5', {}, t(bi('Очередь kubelet на выселение', 'kubelet’s eviction queue'))));
      parts.push(h('table.x4-table', {},
        h('tr', {}, ...[bi('Под', 'Pod'), bi('Превышает запрос?', 'Over its request?'), bi('Приоритет', 'Priority'), bi('Сверх запроса, МиБ', 'Above the request, MiB')].map((c) => h('th', {}, t(c)))),
        ...st.rows.map((r, i) => h('tr', { class: i === 0 ? 'hot' : '' }, h('td', {}, r.name), h('td', {}, r.exceeds ? t(bi('да', 'yes')) : t(bi('нет', 'no'))), h('td', {}, String(r.prio)), h('td', {}, r.exceeds ? String(r.over) : '—')))));
    }
    if (st.message && !f.stop) {
      parts.push(h('h5', {}, `$ kubectl describe pod ${st.evicted} | grep Message`));
      parts.push(h('pre.dx-term', {}, st.message));
      parts.push(h('p', {}, t(bi('Сообщение говорит, что свободной памяти на узле стало меньше порога и этот контейнер занимал больше своего запроса.', 'The message says the node’s free memory fell below the threshold and this container used more than its request.'))));
    }
    return parts.length ? h('div.dx-below', {}, ...parts) : null;
  },
  delta(_prev, next, c) {
    if (c.kind !== 'param' && c.kind !== 'break') return null;
    const ev = next.find((x) => x.state.evicted)?.state.evicted;
    const oomOwn = next.some((x) => x.id === 'oom-own');
    const sys = next.find((x) => x.id === 'sys-oom')?.state.killed;
    if (oomOwn) return bi('Теперь hog упирается в собственный предел, и его завершает OOM killer внутри его контрольной группы, а узел нехватки не замечает.', 'Now hog hits its own limit, and the OOM killer inside its control group ends it, while the node never notices a shortage.');
    if (sys) return fmt(bi('Теперь kubelet не вмешивается, и память кончается у всей машины. Ядро завершает {n}.', 'Now kubelet does not step in, and the whole machine runs out of memory. The kernel ends {n}.'), { n: sys });
    if (ev) return fmt(bi('Теперь первым в очереди kubelet стоит {n}, его и выселяют.', 'Now {n} is first in kubelet’s queue, and it is the one evicted.'), { n: ev });
    return bi('Теперь памяти узлу хватает, и kubelet никого не выселяет.', 'Now the node has enough memory, and kubelet evicts nobody.');
  },
};

