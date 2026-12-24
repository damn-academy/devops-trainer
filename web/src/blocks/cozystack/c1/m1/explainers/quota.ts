// cozy.x.c1-quota — «Квота тенанта». The bars of tenant academy (CPU limits,
// memory limits, storage) and of its child tenant teama: what is given to the
// children, what the tenant's own applications use, what is free. The learner
// orders a Postgres in academy or in teama, or a child tenant, and the model
// shows where Cozystack 1.8.0 refuses: a child tenant is checked by
// cozystack-api at creation against what its parent has left (quota minus
// children minus own use), while an application is accepted at once and its
// pods meet the ResourceQuota one by one, so an order may run one instance
// and leave the next one refused. Numbers: tenant academy of transcript 02
// (8 CPU, 16Gi, 60Gi), teama of transcript 08 (2 CPU, 4Gi), Postgres orders
// of transcript 03 (two t1.micro, 2Gi each), Redis cache and VM billing of
// transcript 10 (4.25 CPU of limits). Presets: cozy-lib _resourcepresets.tpl;
// requests are a tenth of the CPU limits and equal to the memory limits
// (_resources.tpl). Messages: transcripts 08 and 10. After the instances the
// chart's post-install hook init-job (limits cpu 1, memory 512Mi,
// packages/apps/postgres/templates/_postgresjobs.tpl, init-job.yaml) passes
// the same quota; its refusal and the failed install are modelled after the
// preflight hook of transcript 10. teama bounds only CPU and memory, so its
// tenant-quota-allocated holds requests.storage from academy's pool
// (transcripts 02 and 08; internal/controller/tenantquota/reconciler.go).

import { h } from '../../../../../core/dom';
import { bi, t, type Bi } from '../../../../../core/i18n';
import { el, envelope, line, mover, num, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../../deep/explainers/kit';

export const PRESETS: Record<string, { cpu: number; mem: number }> = {
  't1.micro': { cpu: 0.5, mem: 256 },
  't1.small': { cpu: 1, mem: 512 },
  't1.medium': { cpu: 2, mem: 1024 },
  't1.large': { cpu: 4, mem: 2048 },
};
/** Every instance gets a volume of this size, GiB. */
const SIZE = 2;
const CHART = 'postgres@0.0.0+746fab0ad290';

/** A CPU amount as Kubernetes prints a quantity: 5, 750m, 5250m. */
export function cpuQ(x: number): string {
  const m = Math.round(x * 1000);
  return m % 1000 === 0 ? String(m / 1000) : `${m}m`;
}
/** Memory in MiB as a quantity: 512Mi, 4Gi. */
export function memQ(mi: number): string {
  if (mi === 0) return '0';
  return mi % 1024 === 0 ? `${mi / 1024}Gi` : `${mi}Mi`;
}
const cpuRu = (x: number) => num(x, 2).ru;
const cpuEn = (x: number) => num(x, 2).en;
/** «1 процессор», «2 процессора», «5 процессоров», «0,75 процессора». */
function procRu(x: number): string {
  const n = cpuRu(x);
  if (!Number.isInteger(x)) return `${n} процессора`;
  const d = x % 10, dd = x % 100;
  const w = d === 1 && dd !== 11 ? 'процессор' : d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? 'процессора' : 'процессоров';
  return `${n} ${w}`;
}
const procEn = (x: number) => `${cpuEn(x)} CPU${x === 1 ? '' : 's'}`;
/** Genitive after «без», «из»: «1 процессора», «2 процессоров», «0,75 процессора». */
function procGenRu(x: number): string {
  const n = cpuRu(x);
  const d = x % 10, dd = x % 100;
  return `${n} ${!Number.isInteger(x) || (d === 1 && dd !== 11) ? 'процессора' : 'процессоров'}`;
}
/** A participle that agrees with a number: one CPU «выданного», several «выданных». */
const agreeRu = (x: number, one: string, many: string) => (Number.isInteger(x) && x % 10 === 1 && x % 100 !== 11 ? one : many);
/** What is still free, said so that zero reads naturally. */
const freeRu = (x: number) => (x <= 1e-9 ? 'свободных процессоров уже не осталось' : `свободно только ${procRu(x)}`);
const freeEn = (x: number) => (x <= 1e-9 ? 'no CPU is free any more' : `only ${procEn(x)} ${x === 1 ? 'is' : 'are'} free`);
/** «Единственный экземпляр», «Оба экземпляра», «Все три экземпляра». */
const allInstRu = (n: number) => (n === 1 ? 'Единственный экземпляр' : n === 2 ? 'Оба экземпляра' : 'Все три экземпляра');
const allInstEn = (n: number) => (n === 1 ? 'The only instance' : n === 2 ? 'Both instances' : 'All three instances');
/** «1 экземпляр», «2 экземпляра». */
const instRu = (n: number) => `${n} ${n === 1 ? 'экземпляр' : n < 5 ? 'экземпляра' : 'экземпляров'}`;
const instEn = (n: number) => `${n} instance${n === 1 ? '' : 's'}`;

type Spot = 'admin' | 'api' | 'helm' | 'cnpg' | 'academy' | 'teama';

export interface Usage { cpu: number; mem: number; sto: number }
export interface TenantBar {
  /** spec.resourceQuotas: CPU, memory in MiB, storage in GiB (0: no quota on storage). */
  cpu: number;
  mem: number;
  sto: number;
  /** Given to child tenants. */
  given: { cpu: number; mem: number };
  /** Used by the tenant's own pods and volumes. */
  used: Usage;
  /** Storage used by the volumes of child tenants that do not bound storage themselves (teama), GiB: it comes out of this tenant's pool. */
  childSto: number;
}
export interface QPod { name: string; tenant: 'academy' | 'teama'; cpu: number; mem: number; ok: boolean }
export interface QuotaState {
  academy: TenantBar;
  teama: TenantBar;
  /** A child tenant created in this run. */
  sandbox?: number;
  /** A child tenant asked for and refused: its request is drawn as a ghost over what is free. */
  sandboxAsk?: number;
  /** The chart's post-install hook job init-job: its pod runs, has finished, or was refused by the quota. */
  hook?: { tenant: 'academy' | 'teama'; st: 'running' | 'done' | 'refused' };
  /** The HelmRelease of the order: installing, failed on a timeout, or installed. */
  helm?: 'installing' | 'failed' | 'ready';
  pods: QPod[];
  /** Where the order is: not sent, accepted, refused at creation. */
  order: 'none' | 'sent' | 'accepted' | 'refused';
  /** The namespace of the ordered application. */
  ns?: string;
  /** Lines of the conditions of the application, as kubectl prints them. */
  conditions: string[];
  /** What kubectl shows at this step. */
  out: string[];
  at: Spot | null;
  from?: Spot;
  card?: string[];
}

/** The tenants as the run starts: the situation knob of the breaks applied. */
export function start(broken: Set<string>): QuotaState {
  const teamaCpu = broken.has('child-grew') ? 6 : 2;
  const teamaMem = broken.has('child-grew') ? 8192 : 4096;
  const own: Usage = { cpu: 1, mem: 512, sto: 4 };
  if (broken.has('own-full')) {
    // The tenant of transcript 08, which the lesson prints: besides orders, the Redis cache, the bucket
    // artifacts and the billing VM run, 5600m of CPU limits, about 2500Mi of memory and 8Gi of storage in all.
    own.cpu += 4.6;
    own.mem += 1988;
    own.sto += 4;
  }
  return {
    academy: { cpu: 8, mem: 16384, sto: 60, given: { cpu: teamaCpu, mem: teamaMem }, used: own, childSto: 0 },
    teama: { cpu: teamaCpu, mem: teamaMem, sto: 0, given: { cpu: 0, mem: 0 }, used: { cpu: 0, mem: 0, sto: 0 }, childSto: 0 },
    pods: [],
    order: 'none',
    conditions: [],
    out: [],
    at: null,
  };
}

/** What a tenant may still use for its own pods: its quota minus what its children got minus what it uses. */
export const free = (b: TenantBar) => ({ cpu: b.cpu - b.given.cpu - b.used.cpu, mem: b.mem - b.given.mem - b.used.mem });

const bytes = (mi: number) => String(mi * 1048576);
/** One line of `kubectl get resourcequota`, in the columns of transcripts 02 and 08 (REQUEST, then LIMIT). */
const quotaLine = (name: string, b: TenantBar, pool: boolean) => {
  const capCpu = pool ? b.cpu - b.given.cpu : b.cpu;
  const capMem = pool ? b.mem - b.given.mem : b.mem;
  // The shared storage pool: what teama's volumes took is out of academy's allocated cap, the way
  // teama's cap is academy's pool minus academy's own claims (transcript 08; tenantquota/reconciler.go).
  // A ResourceQuota counts only the claims of its own namespace.
  const capSto = pool ? b.sto - b.childSto : b.sto;
  const usedSto = b.used.sto;
  const req = `requests.cpu: ${cpuQ(b.used.cpu / 10)}/${cpuQ(capCpu / 10)}, requests.memory: ${bytes(b.used.mem)}/${bytes(capMem)}${b.sto ? `, requests.storage: ${usedSto}Gi/${capSto}Gi` : ''}`;
  const lim = `limits.cpu: ${cpuQ(b.used.cpu)}/${cpuQ(capCpu)}, limits.memory: ${memQ(b.used.mem)}/${memQ(capMem)}`;
  return `${name.padEnd(25)}${req}   ${lim}`;
};
export function quotaOut(s: QuotaState, ns: 'academy' | 'teama'): string[] {
  const b = s[ns];
  const lines = [`$ kubectl get resourcequota -n ${ns === 'academy' ? 'tenant-academy' : 'tenant-academy-teama'}`, `${'NAME'.padEnd(25)}REQUEST   LIMIT`, quotaLine('tenant-quota', b, false)];
  if (ns === 'academy') lines.push(quotaLine('tenant-quota-allocated', b, true));
  // teama does not bound storage itself: the controller ties it to academy's pool (others' use taken out).
  else lines.push(`${'tenant-quota-allocated'.padEnd(25)}requests.storage: ${s.teama.used.sto}Gi/${s.academy.sto - s.academy.used.sto}Gi`);
  return lines;
}

/** The refusal of a pod by the quota, in the words of the ResourceQuota admission (transcripts 08 and 10): only the exceeded resources are named. */
export function podRefusal(pod: string, quota: string, req: { cpu: number; mem: number }, used: { cpu: number; mem: number }, cap: { cpu: number; mem: number }): string {
  const rows: [string, string, string, string][] = [];
  if (used.cpu + req.cpu > cap.cpu) rows.push(['limits.cpu', cpuQ(req.cpu), cpuQ(used.cpu), cpuQ(cap.cpu)]);
  if (used.mem + req.mem > cap.mem) rows.push(['limits.memory', memQ(req.mem), memQ(used.mem), memQ(cap.mem)]);
  if (used.cpu + req.cpu > cap.cpu) rows.push(['requests.cpu', cpuQ(req.cpu / 10), cpuQ(used.cpu / 10), cpuQ(cap.cpu / 10)]);
  if (used.mem + req.mem > cap.mem) rows.push(['requests.memory', memQ(req.mem), memQ(used.mem), memQ(cap.mem)]);
  const part = (i: 1 | 2 | 3) => rows.map((r) => `${r[0]}=${r[i]}`).join(',');
  return `Error creating: pods "${pod}" is forbidden: exceeded quota: ${quota}, requested: ${part(1)}, used: ${part(2)}, limited: ${part(3)}`;
}

const cap = (ru: string, en: string): Bi => bi(ru, en);

export function quotaRun(p: Params, broken: Set<string>): Frame<QuotaState>[] {
  const out: Frame<QuotaState>[] = [];
  const base = start(broken);
  const push = (id: string, caption: Bi, focus: string, patch: Partial<QuotaState> = {}, stop?: Frame<QuotaState>['stop']) => {
    const prev = out.length ? out[out.length - 1].state : base;
    out.push({ id, caption, focus, state: { ...prev, at: null, from: undefined, card: undefined, ...patch }, ...(stop ? { stop } : {}) });
  };
  const a = base.academy;
  const fa = free(a);
  const situation = broken.has('child-grew')
    ? cap(`Суперадминистратор academy недавно увеличил квоту дочернего тенанта teama до ${procRu(a.given.cpu)} и 8 ГиБ памяти. Поэтому из ${procGenRu(a.cpu)} квоты academy собственным приложениям тенанта остаётся ${procRu(a.cpu - a.given.cpu)}, а база orders уже занимает из них ${procRu(1)}.`, `A super-admin of academy recently raised the quota of the child tenant teama to ${procEn(a.given.cpu)} and 8 GiB of memory. So of the ${procEn(a.cpu)} of academy’s quota, the tenant’s own applications keep ${procEn(a.cpu - a.given.cpu)}, and the orders database already uses ${procEn(1)} of them.`)
    : broken.has('own-full')
      ? cap(`В academy, кроме базы orders, уже работают кэш Redis cache, бакет artifacts и виртуальная машина billing, и вместе они занимают ${procRu(a.used.cpu)} лимитов, как в выводе kubectl из урока. Дочернему тенанту teama выдано ${procRu(a.given.cpu)}, так что свободно ${procRu(fa.cpu)}.`, `Besides the orders database, academy already runs the Redis cache, the bucket artifacts and the billing VM, and together they use ${procEn(a.used.cpu)} of limits, as in the kubectl output of the lesson. The child tenant teama got ${procEn(a.given.cpu)}, so ${procEn(fa.cpu)} are free.`)
      : cap(`У тенанта academy квота ${procRu(a.cpu)}, 16 ГиБ памяти и 60 ГиБ хранилища. Дочернему тенанту teama выдано ${procRu(a.given.cpu)} и 4 ГиБ, а база orders из двух экземпляров t1.micro занимает ${procRu(1)}, поэтому свободно ${procRu(fa.cpu)}.`, `The academy tenant has a quota of ${procEn(a.cpu)}, 16 GiB of memory and 60 GiB of storage. The child tenant teama got ${procEn(a.given.cpu)} and 4 GiB, and the orders database, two t1.micro instances, uses ${procEn(1)}, so ${procEn(fa.cpu)} are free.`);
  push('start', situation, 'academy', { out: quotaOut(base, 'academy') });

  if (p.order === 'tenant') {
    const want = Number(p.childCpu);
    const left = fa.cpu;
    push('order', cap(
      `Суперадминистратор academy отправляет объект Tenant с именем sandbox и квотой ${procRu(want)}. Создавать дочерние тенанты может только уровень super-admin, поэтому заказ подаёт он, а не администратор.`,
      `A super-admin of academy sends a Tenant object named sandbox with a quota of ${procEn(want)}. Only the super-admin level may create child tenants, so the order comes from them, not from an administrator.`,
    ), 'admin', { order: 'sent', at: 'admin', card: ['Tenant sandbox', `cpu: "${want}"`] });
    if (want > left) {
      const msg = `The Tenant "sandbox" is invalid:\n* spec.resourceQuotas[cpu]: Forbidden: requested ${cpuQ(want)} exceeds the remaining "cpu" quota of ${cpuQ(left)} of the tenant owning namespace tenant-academy (it allows ${cpuQ(a.cpu)}, ${cpuQ(a.given.cpu)} already allocated to other sub-tenants, ${cpuQ(a.used.cpu)} currently in use by its pool); a tenant may not be granted more quota than its nearest ancestor bounding a resource has left`;
      push('refused', cap(
        `cozystack-api проверяет квоту дочернего тенанта сразу. Остаток academy — ${procRu(a.cpu)} без ${procGenRu(a.given.cpu)}, ${agreeRu(a.given.cpu, 'выданного', 'выданных')} teama, и без ${procGenRu(a.used.cpu)}, ${agreeRu(a.used.cpu, 'занятого', 'занятых')} подами academy, то есть ${procRu(left)}. Запрошено больше, поэтому объект отклонён.`,
        `cozystack-api checks a child tenant’s quota at once. Academy has ${procEn(a.cpu)} minus the ${procEn(a.given.cpu)} given to teama and the ${procEn(a.used.cpu)} its pods use, that is ${procEn(left)} left. More was asked for, so the object is rejected.`,
      ), 'api', { order: 'refused', at: 'api', from: 'admin', card: ['Tenant sandbox', 'Forbidden'], sandboxAsk: want, out: ['$ kubectl apply -f tenant-sandbox.yaml', msg, '[exit code 1]'] }, {
        tool: `$ kubectl apply -f tenant-sandbox.yaml\n${msg}`,
        note: cap('Дочерний тенант отклонён при создании: объекта нет, HelmRelease не появился.', 'The child tenant was rejected at creation: there is no object and no HelmRelease.'),
      });
      return out;
    }
    const next: QuotaState = { ...out[out.length - 1].state, academy: { ...a, given: { cpu: a.given.cpu + want, mem: a.given.mem } }, sandbox: want };
    push('accepted', cap(
      `Остаток academy — ${procRu(left)}, и запрошенные ${procRu(want)} в него помещаются, поэтому cozystack-api принимает тенант sandbox. Его квота вычитается из квоты academy: шкала «выдано дочерним» выросла, а квота tenant-quota-allocated тенанта academy уменьшилась на ${procRu(want)}.`,
      `Academy has ${procEn(left)} left, and the ${procEn(want)} asked for fit, so cozystack-api accepts the sandbox tenant. Its quota is taken out of academy’s: the bar “given to children” grew, and academy’s tenant-quota-allocated shrank by ${procEn(want)}.`,
    ), 'api', { order: 'accepted', at: 'academy', from: 'api', card: ['Tenant sandbox', 'Ready'], academy: next.academy, sandbox: want, out: quotaOut(next, 'academy') });
    push('after', cap(
      `Теперь собственным приложениям academy свободно ${procRu(free(next.academy).cpu)}. Дочерний тенант ещё ничего не запустил, но его квота уже не достанется приложениям родителя, и следующий заказ в academy встретит меньший остаток.`,
      `Academy’s own applications now have ${procEn(free(next.academy).cpu)} free. The child tenant has not run anything yet, but its quota no longer goes to the parent’s applications, and the next order in academy meets a smaller remainder.`,
    ), 'academy');
    return out;
  }

  // A Postgres order.
  const where = String(p.where) === 'teama' ? 'teama' : 'academy';
  const n = Number(p.replicas);
  const preset = PRESETS[String(p.preset)] ?? PRESETS['t1.small'];
  const ns = where === 'academy' ? 'tenant-academy' : 'tenant-academy-teama';
  push('order', cap(
    `Администратор academy заказывает Postgres reports в ${where === 'academy' ? 'своём тенанте' : 'дочернем тенанте teama'}: ${instRu(n)} размера ${p.preset}, каждому нужно ${procRu(preset.cpu)} и ${memQ(preset.mem)} памяти. Заказ уходит в cozystack-api.`,
    `The administrator of academy orders Postgres reports in ${where === 'academy' ? 'their own tenant' : 'the child tenant teama'}: ${instEn(n)} of size ${p.preset}, each needs ${procEn(preset.cpu)} and ${memQ(preset.mem)} of memory. The order goes to cozystack-api.`,
  ), 'admin', { order: 'sent', at: 'admin', card: ['Postgres reports', `replicas: ${n}`, `resourcesPreset: ${p.preset}`] });
  push('accepted', cap(
    'Сервер cozystack-api проверяет права и схему, а квоту приложений при создании не проверяет. Он принимает объект reports и создаёт по нему HelmRelease postgres-reports, то есть передаёт заказ контроллеру Helm.',
    'The server cozystack-api checks permissions and the schema, but does not check the quota of applications at creation. It accepts the object reports and creates the HelmRelease postgres-reports from it, which hands the order to the Helm controller.',
  ), 'api', {
    order: 'accepted', ns, helm: 'installing', at: 'helm', from: 'api', card: ['HelmRelease', 'postgres-reports'],
    conditions: ["Ready=Unknown Progressing: Running 'install' action with timeout of 10m0s"],
    out: [`$ kubectl get postgreses.apps.cozystack.io -n ${ns} reports`, 'NAME      READY     WORKLOADS   AGE   VERSION', 'reports   Unknown   <none>      1s    <unknown>'],
  });
  push('install', cap(
    `Контроллер Helm устанавливает чарт postgres и создаёт объект Cluster на ${instRu(n)}. Оператор CloudNativePG получает его и начинает создавать поды, а установка ждёт готовности Cluster не дольше 10 минут.`,
    `The Helm controller installs the postgres chart and creates a Cluster object for ${instEn(n)}. The CloudNativePG operator gets it and starts creating pods, while the install waits for the Cluster to become ready for at most 10 minutes.`,
  ), 'helm', { at: 'cnpg', from: 'helm', card: ['Cluster postgres-reports', `instances: ${n}`] });

  const pods: QPod[] = [];
  let bar = { ...out[out.length - 1].state[where] };
  let academyNow = out[out.length - 1].state.academy;
  for (let i = 1; i <= n; i++) {
    const job = i === 1 ? `postgres-reports-1-initdb` : `postgres-reports-${i}-join`;
    const podName = `${job}-${['jdrsv', 'x7k2p', 'm4q9t'][i - 1]}`;
    const avail = where === 'academy' ? free(bar) : { cpu: bar.cpu - bar.used.cpu, mem: bar.mem - bar.used.mem };
    const fits = preset.cpu <= avail.cpu + 1e-9 && preset.mem <= avail.mem;
    if (!fits) {
      const quota = where === 'academy' ? 'tenant-quota-allocated' : 'tenant-quota';
      const capq = where === 'academy' ? { cpu: bar.cpu - bar.given.cpu, mem: bar.mem - bar.given.mem } : { cpu: bar.cpu, mem: bar.mem };
      const ev = podRefusal(podName, quota, preset, bar.used, capq);
      pods.push({ name: `postgres-reports-${i}`, tenant: where, cpu: preset.cpu, mem: preset.mem, ok: false });
      const evLine = `Warning   FailedCreate   job/${job}   ${ev}`;
      const left = Math.max(0, avail.cpu);
      push(`refused-${i}`, i === 1
        ? cap(
          `Оператор создаёт задание ${job} для первого экземпляра, но его под просит ${procRu(preset.cpu)}, а в ${where} ${freeRu(left)}. ResourceQuota ${quota} не пропускает под, и Cluster остаётся в состоянии «Setting up primary» без единого пода.`,
          `The operator creates the job ${job} for the first instance, but its pod asks for ${procEn(preset.cpu)}, while in ${where} ${freeEn(left)}. The ResourceQuota ${quota} does not let the pod in, and the Cluster stays in “Setting up primary” without a single pod.`,
        )
        : cap(
          `Для экземпляра номер ${i} оператор создаёт задание ${job}, но ${left <= 1e-9 ? 'свободных процессоров уже не осталось' : `свободно уже только ${procRu(left)}`}, а под просит ${procRu(preset.cpu)}. Квота ${quota} отказывает этому поду, хотя ${i === 2 ? 'первый экземпляр уже работает' : 'предыдущие экземпляры уже работают'}: квота проверяет каждый под отдельно, в момент его создания.`,
          `For instance number ${i} the operator creates the job ${job}, but ${left <= 1e-9 ? 'no CPU is free any more' : `only ${procEn(left)} ${left === 1 ? 'is' : 'are'} free by now`}, while the pod asks for ${procEn(preset.cpu)}. The quota ${quota} rejects this pod, although ${i === 2 ? 'the first instance' : 'the earlier instances'} already ${i === 2 ? 'runs' : 'run'}: the quota checks every pod on its own, when it is created.`,
        ), where, { pods: [...pods], at: where, from: 'cnpg', card: [`pod ${job}`, 'exceeded quota'], out: [`$ kubectl get events -n ${ns} | grep -i quota`, evLine] });
      const fail = `Helm install failed for release ${ns}/postgres-reports with chart ${CHART}: timeout waiting for: [Cluster/${ns}/postgres-reports status: 'InProgress']`;
      const wl = pods.some((x) => x.ok) ? 'WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational' : 'WorkloadsReady=False WorkloadMonitorCheck: One or more workloads are not operational';
      push('timeout', pods.some((x) => x.ok)
        ? cap(
          'Через 10 минут контроллер Helm перестаёт ждать, пока Cluster соберёт все экземпляры, и установка завершается ошибкой: Ready и Released становятся False. WorkloadsReady остаётся True, потому что базе хватает одного работающего экземпляра, и причину видно только в событиях.',
          'After 10 minutes the Helm controller stops waiting for the Cluster to gather all its instances, and the install fails: Ready and Released become False. WorkloadsReady stays True, because one working instance is enough for the database, and only the events show the cause.',
        )
        : cap(
          'Через 10 минут контроллер Helm перестаёт ждать, и установка завершается ошибкой: Ready и Released становятся False с причиной InstallFailed, а WorkloadsReady остаётся False. В сообщении нет ни слова о квоте, поэтому искать причину нужно в событиях пространства имён.',
          'After 10 minutes the Helm controller stops waiting, and the install fails: Ready and Released become False with reason InstallFailed, and WorkloadsReady stays False. The message says nothing about the quota, so the cause has to be looked for in the namespace’s events.',
        ), 'helm', {
        helm: 'failed',
        conditions: [`Ready=False InstallFailed: ${fail}`, `Released=False InstallFailed: ${fail}`, wl],
      }, {
        tool: `$ kubectl get events -n ${ns} | grep -i quota\n${evLine}`,
        note: cap('Приложение принято, а под не прошёл квоту тенанта.', 'The application was accepted, and a pod did not pass the tenant’s quota.'),
      });
      return out;
    }
    bar = { ...bar, used: { cpu: bar.used.cpu + preset.cpu, mem: bar.used.mem + preset.mem, sto: bar.used.sto + SIZE } };
    // teama bounds no storage: its volume is taken from academy's pool.
    if (where === 'teama') academyNow = { ...academyNow, childSto: academyNow.childSto + SIZE };
    pods.push({ name: `postgres-reports-${i}`, tenant: where, cpu: preset.cpu, mem: preset.mem, ok: true });
    const after = where === 'academy' ? free(bar).cpu : bar.cpu - bar.used.cpu;
    const nowState = { ...out[out.length - 1].state, [where]: bar, ...(where === 'teama' ? { academy: academyNow } : {}) } as QuotaState;
    push(`pod-${i}`, cap(
      `${i === 1 ? 'Под задания initdb размером с экземпляр готовит базу, затем оператор запускает' : 'Оператор запускает реплику'} postgres-reports-${i}. Квота пропускает под на ${procRu(preset.cpu)}, потому что свободно было ${procRu(avail.cpu)}. Теперь в ${where} свободно ${procRu(after)}, а том 2 ГиБ занял место в хранилище${where === 'teama' ? ' academy, общем для обоих тенантов' : ''}.`,
      `${i === 1 ? 'An initdb pod of the instance’s size prepares the database, then the operator starts' : 'The operator starts the replica'} postgres-reports-${i}. The quota lets the pod of ${procEn(preset.cpu)} in: ${procEn(avail.cpu)} ${avail.cpu === 1 ? 'was' : 'were'} free. Now ${where} has ${procEn(after)} free, and a 2 GiB volume took room in ${where === 'teama' ? 'academy’s storage, which both tenants share' : 'the storage'}.`,
    ), where, { [where]: bar, ...(where === 'teama' ? { academy: academyNow } : {}), pods: [...pods], at: where, from: 'cnpg', card: [`postgres-reports-${i}`, `${cpuQ(preset.cpu)} CPU, ${memQ(preset.mem)}`], out: quotaOut(nowState, where) } as Partial<QuotaState>);
  }
  // The post-install hook init-job needs 1 CPU and 512Mi of limits on top of the instances
  // (packages/apps/postgres/templates/_postgresjobs.tpl, init-job.yaml); the Helm controller starts it.
  const hook = `postgres-reports-init-job`;
  const left = where === 'academy' ? free(bar) : { cpu: bar.cpu - bar.used.cpu, mem: bar.mem - bar.used.mem };
  if (left.cpu < 1 - 1e-9 || left.mem < 512) {
    const quota = where === 'academy' ? 'tenant-quota-allocated' : 'tenant-quota';
    const capq = where === 'academy' ? bar.cpu - bar.given.cpu : bar.cpu;
    // The event names only limits.cpu, as the refusal of the preflight hook in transcript 10 does:
    // the tenant's other containers keep requests.cpu under its cap.
    const evLine = `Warning   FailedCreate   job/${hook}   Error creating: pods "${hook}-q8w2n" is forbidden: exceeded quota: ${quota}, requested: limits.cpu=1, used: limits.cpu=${cpuQ(bar.used.cpu)}, limited: limits.cpu=${cpuQ(capq)}`;
    push('refused-hook', cap(
      `${allInstRu(n)} ${n === 1 ? 'работает' : 'работают'}, и контроллер Helm запускает служебное задание чарта ${hook} с лимитом в 1 процессор, но в ${where} ${freeRu(Math.max(0, left.cpu))}. Квота ${quota} не пропускает под задания, и установка не может завершиться, хотя сама база уже принимает запросы.`,
      `${allInstEn(n)} ${n === 1 ? 'runs' : 'run'}, and the Helm controller starts the chart’s job ${hook} with a limit of 1 CPU, but in ${where} ${freeEn(Math.max(0, left.cpu))}. The quota ${quota} rejects the job’s pod, so the install cannot finish, although the database already serves requests.`,
    ), where, { hook: { tenant: where, st: 'refused' }, at: where, from: 'helm', card: ['pod init-job', 'exceeded quota'], out: [`$ kubectl get events -n ${ns} | grep -i quota`, evLine] });
    const fail = `Helm install failed for release ${ns}/postgres-reports with chart ${CHART}: post-install hooks failed: failed early due to stalled resources: [Job/${ns}/${hook} status: 'Failed']`;
    push('timeout', cap(
      'Задание так и не получает под, и контроллер Helm завершает установку ошибкой: Ready и Released становятся False, а WorkloadsReady остаётся True, потому что экземпляры базы работают. Чтобы база стала готовой, в квоте после её экземпляров должен оставаться ещё один процессор.',
      'The job never gets its pod, and the Helm controller fails the install: Ready and Released become False, while WorkloadsReady stays True, because the database instances run. For the database to become ready, one more CPU has to be left in the quota after its instances.',
    ), 'helm', {
      helm: 'failed',
      conditions: [`Ready=False InstallFailed: ${fail}`, `Released=False InstallFailed: ${fail}`, 'WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational'],
    }, {
      tool: `$ kubectl get events -n ${ns} | grep -i quota\n${evLine}`,
      note: cap('Экземпляры прошли квоту, а служебное задание чарта — нет.', 'The instances passed the quota, but the chart’s helper job did not.'),
    });
    return out;
  }
  push('hook', cap(
    `${allInstRu(n)} ${n === 1 ? 'работает' : 'работают'}, и контроллер Helm запускает служебное задание чарта ${hook} с лимитом в 1 процессор и 512 МиБ памяти. Квота пропускает его под, потому что свободно ещё ${procRu(left.cpu)}: задание настраивает роли в базе и завершается.`,
    `${allInstEn(n)} ${n === 1 ? 'runs' : 'run'}, and the Helm controller starts the chart’s job ${hook} with a limit of 1 CPU and 512 MiB of memory. The quota lets its pod in, because ${procEn(left.cpu)} ${left.cpu === 1 ? 'is' : 'are'} still free: the job sets up the roles in the database and finishes.`,
  ), where, { hook: { tenant: where, st: 'running' }, at: where, from: 'helm', card: ['pod init-job', `1 CPU, 512Mi`] });
  const ok = `Helm install succeeded for release ${ns}/postgres-reports.v1 with chart ${CHART}`;
  push('ready', cap(
    `Под задания завершился и вернул свой процессор квоте, а контроллер Helm дождался готовности Cluster. Ready, Released и WorkloadsReady равны True. Попробуйте заказать больше или включить одну из поломок, чтобы увидеть, где платформа откажет.`,
    `The job’s pod has finished and returned its CPU to the quota, and the Helm controller saw the Cluster become ready. Ready, Released and WorkloadsReady are True. Try a bigger order or turn on one of the faults under “Break it” to see where the platform rejects.`,
  ), 'helm', { helm: 'ready', hook: { tenant: where, st: 'done' }, conditions: [`Ready=True InstallSucceeded: ${ok}`, `Released=True InstallSucceeded: ${ok}`, 'WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational'] });
  return out;
}

// ── drawing ─────────────────────────────────────────────────────────────

interface Box { x: number; y: number; w: number; h: number }
interface Layout { admin: Box; api: Box; helm: Box; cnpg: Box; academy: Box; teama: Box; size: { w: number; h: number } }
const WIDE: Layout = {
  admin: { x: 16, y: 16, w: 150, h: 64 },
  api: { x: 196, y: 16, w: 150, h: 64 },
  helm: { x: 376, y: 16, w: 180, h: 64 },
  cnpg: { x: 586, y: 16, w: 178, h: 64 },
  academy: { x: 16, y: 112, w: 470, h: 300 },
  teama: { x: 504, y: 112, w: 260, h: 300 },
  size: { w: 780, h: 428 },
};
// On a phone the four participants stand two by two, and the bars get a line of their own for the label.
const NARROW: Layout = {
  admin: { x: 8, y: 12, w: 166, h: 54 },
  api: { x: 186, y: 12, w: 166, h: 54 },
  helm: { x: 8, y: 78, w: 166, h: 54 },
  cnpg: { x: 186, y: 78, w: 166, h: 54 },
  academy: { x: 8, y: 152, w: 344, h: 330 },
  teama: { x: 8, y: 498, w: 344, h: 250 },
  size: { w: 360, h: 760 },
};
const mid = (b: Box): Pt => [b.x + b.w / 2, b.y + b.h / 2];

/** «под на 1 процессор», «под на 512Mi памяти»: what a refused pod asked for. */
const askRu = (id: string, x: number, unit: (x: number) => string) => (id === 'cpu' ? procRu(x) : `${unit(x)} памяти`);
const askEn = (id: string, x: number, unit: (x: number) => string) => (id === 'cpu' ? procEn(x) : `${unit(x)} of memory`);

function bars(g: SVGGElement, b: Box, s: QuotaState, who: 'academy' | 'teama', narrow: boolean) {
  const bar = s[who];
  const pods = s.pods;
  const inner = b.w - 24;
  const hook = s.hook?.tenant === who ? s.hook : undefined;
  const rows: { id: string; label: Bi; total: number; given: number; givenLabel: Bi; used: number; extra: number[]; refused: number; refusedBy: Bi | null; running: number; unit: (x: number) => string }[] = [
    {
      id: 'cpu', label: bi('процессор, лимиты', 'CPU, limits'), total: bar.cpu, given: bar.given.cpu, givenLabel: bi('выдано дочерним', 'given to children'), used: bar.used.cpu,
      extra: pods.filter((p) => p.ok && p.tenant === who).map((p) => p.cpu),
      refused: hook?.st === 'refused' ? 1 : pods.filter((p) => !p.ok && p.tenant === who).reduce((x, p) => x + p.cpu, 0),
      refusedBy: hook?.st === 'refused' ? bi('под задания init-job', 'the init-job pod') : null,
      running: hook?.st === 'running' ? 1 : 0, unit: cpuQ,
    },
    {
      id: 'mem', label: bi('память, лимиты', 'memory, limits'), total: bar.mem, given: bar.given.mem, givenLabel: bi('выдано дочерним', 'given to children'), used: bar.used.mem,
      extra: pods.filter((p) => p.ok && p.tenant === who).map((p) => p.mem), refused: 0, refusedBy: null, running: hook?.st === 'running' ? 512 : 0, unit: memQ,
    },
  ];
  if (bar.sto) {
    rows.push({
      id: 'sto', label: bi('хранилище', 'storage'), total: bar.sto, given: bar.childSto, givenLabel: bi('тома teama', 'teama’s volumes'), used: bar.used.sto,
      extra: pods.filter((p) => p.ok && p.tenant === who).map(() => SIZE), refused: 0, refusedBy: null, running: 0, unit: (x) => `${x}Gi`,
    });
  }
  // A refusal under a bar may take two lines in the narrow box of teama: its rows stand further apart.
  const step = narrow ? 76 : who === 'teama' ? 84 : 62;
  const wrapAt = Math.floor(inner / 6.2);
  rows.forEach((r, i) => {
    const y = b.y + 58 + i * step;
    // On a phone the label takes two lines of 12px type above the bar.
    const by = narrow ? y + 22 : y + 8;
    const k = inner / r.total;
    const newOnes = r.extra.reduce((x, y2) => x + y2, 0);
    const oldUsed = r.used - newOnes;
    const nums = `${r.unit(r.used)} ${t(bi('занято', 'used'))}${r.given ? ` + ${r.unit(r.given)} ${t(r.givenLabel)}` : ''} ${t(bi('из', 'of'))} ${r.unit(r.total)}`;
    const label = narrow
      ? text(b.x + 12, y, `${t(r.label)}:\n${nums}`, 'dx-small dx-lab12', 0, 'start', 13)
      : text(b.x + 12, y, `${t(r.label)}: ${nums}`, 'dx-small', 0, 'start');
    // A child tenant's request that did not fit: a ghost over what was free.
    const ghost = r.id === 'cpu' && who === 'academy' && s.sandboxAsk ? s.sandboxAsk : 0;
    const from = b.x + 12 + r.used * k;
    const refusedTxt = r.refusedBy
      ? bi(`${r.refusedBy.ru} на ${askRu(r.id, r.refused, r.unit)} не прошёл квоту`, `${r.refusedBy.en} of ${askEn(r.id, r.refused, r.unit)} did not fit in the quota`)
      : bi(`под на ${askRu(r.id, r.refused, r.unit)} не прошёл квоту`, `a pod of ${askEn(r.id, r.refused, r.unit)} did not fit in the quota`);
    g.append(el(`${who}-${r.id}`, scene, '',
      label,
      rect(b.x + 12, by, inner, 18, 'fill-idle', 3),
      // Given to children (or used by their volumes) is drawn from the right end in lilac.
      r.given ? rect(b.x + 12 + inner - r.given * k, by, r.given * k, 18, 'fill-given', 3) : null,
      oldUsed > 0 ? rect(b.x + 12, by, oldUsed * k, 18, 'fill-ok', 3) : null,
      newOnes > 0 ? rect(b.x + 12 + oldUsed * k, by, Math.max(4, newOnes * k), 18, 'fill-ok dx-pop', 3) : null,
      // The hook job's pod while it runs: a dashed piece after the instances.
      r.running > 0 ? rect(from, by, Math.max(4, r.running * k), 18, 'fill-hook dx-pop', 3) : null,
      // A refused pod shows where it would have gone: past the free part, in red.
      // When the bar is already full, the red piece overlaps its end, so its size stays visible.
      r.refused > 0 ? rect(Math.min(from, b.x + 12 + inner - Math.min(r.refused * k, inner)), by + 22, Math.min(r.refused * k, inner), 8, 'fill-err', 2) : null,
      r.refused > 0 ? text(b.x + 12, by + 42, t(refusedTxt), 'dx-small dx-errt', wrapAt, 'start', 12) : null,
      ghost ? rect(from, by - 3, Math.min(ghost * k, inner - r.used * k + 6), 24, 'ghost-err', 3) : null,
      ghost ? text(b.x + 12, by + 36, t(bi(`запрошено для sandbox: ${procRu(ghost)}, свободно: ${procRu(Math.max(0, free(bar).cpu))}`, `asked for sandbox: ${procEn(ghost)}, free: ${procEn(Math.max(0, free(bar).cpu))}`)), 'dx-small dx-errt') : null));
  });
  if (who === 'academy' && s.sandbox) {
    g.append(el('sandbox', scene, 'dx-pop', rect(b.x + b.w - 130, b.y + 10, 118, 24, 'chip', 4), text(b.x + b.w - 71, b.y + 26, `sandbox: ${cpuQ(s.sandbox)} CPU`, 'dx-mono dx-small', 0, 'middle')));
  }
}

/** What a participant is doing in this frame: the line under its name. */
function doing(spot: 'api' | 'helm' | 'cnpg', s: QuotaState, isTenant: boolean): { text: Bi; err: boolean } {
  if (spot === 'api') {
    return s.order === 'refused' ? { text: bi('отклонил', 'refused'), err: true }
      : s.order === 'accepted' ? { text: bi('принял', 'accepted'), err: false }
        : { text: bi('ждёт заказ', 'waits for an order'), err: false };
  }
  if (isTenant) return { text: bi('в заказе тенанта не участвует', 'not part of a tenant order'), err: false };
  if (spot === 'helm') {
    return s.helm === 'failed' ? { text: bi('установка: ошибка через 10 мин', 'install failed after 10 min'), err: true }
      : s.helm === 'ready' ? { text: bi('установил чарт', 'chart installed'), err: false }
        : s.helm === 'installing' ? { text: bi('ставит чарт, ждёт до 10 мин', 'installing, waits up to 10 min'), err: false }
          : { text: bi('ждёт HelmRelease', 'waits for a HelmRelease'), err: false };
  }
  if (s.pods.some((p) => !p.ok)) return { text: bi('под не создан', 'a pod was not created'), err: true };
  if (s.hook) return { text: bi('экземпляры работают', 'the instances run'), err: false };
  return s.pods.length ? { text: bi('создаёт поды', 'creates the pods'), err: false } : { text: bi('ждёт объект Cluster', 'waits for a Cluster'), err: false };
}

function draw(g: SVGGElement, f: Frame<QuotaState>, v: { narrow: boolean; p: Params; animate: boolean }) {
  const L = v.narrow ? NARROW : WIDE;
  const s = f.state;
  const add = (...xs: SVGElement[]) => xs.forEach((x) => g.append(x));
  const isTenant = v.p.order === 'tenant';
  const refused = s.order === 'refused' || s.pods.some((p) => !p.ok) || s.hook?.st === 'refused';
  const right = (b: Box): Pt => [b.x + b.w, mid(b)[1]];
  const leftOf = (b: Box): Pt => [b.x, mid(b)[1]];
  add(line(right(L.admin), leftOf(L.api), s.order !== 'none' ? 'wire' : 'wire-dash'));
  // cozystack-api → HelmRelease: beside it on a wide screen, under it on a phone.
  add(v.narrow ? line([mid(L.api)[0], L.api.y + L.api.h], [L.helm.x + L.helm.w - 20, L.helm.y], isTenant ? 'wire-thin' : s.helm ? 'wire' : 'wire-dash')
    : line(right(L.api), leftOf(L.helm), isTenant ? 'wire-thin' : s.helm ? 'wire' : 'wire-dash'));
  add(line(right(L.helm), leftOf(L.cnpg), isTenant ? 'wire-thin' : s.helm && f.id !== 'accepted' ? 'wire' : 'wire-dash'));
  g.append(el('admin', scene, '', rect(L.admin.x, L.admin.y, L.admin.w, L.admin.h, 'box'),
    text(mid(L.admin)[0], L.admin.y + 24, isTenant ? 'super-admin' : 'admin', 'dx-mono dx-small', 0, 'middle'),
    text(mid(L.admin)[0], L.admin.y + 41, t(bi('тенанта academy', 'of the academy tenant')), 'dx-small dx-muted', 0, 'middle')));
  const api = doing('api', s, isTenant);
  g.append(el('api', scene, '', rect(L.api.x, L.api.y, L.api.w, L.api.h, s.order === 'refused' ? 'box box-err' : s.order === 'accepted' ? 'box box-ok' : 'box'),
    text(mid(L.api)[0], L.api.y + 24, 'cozystack-api', 'dx-mono dx-small', 0, 'middle'),
    text(mid(L.api)[0], L.api.y + 41, t(api.text), api.err ? 'dx-small dx-errt' : 'dx-small dx-muted', 0, 'middle')));
  const helm = doing('helm', s, isTenant);
  g.append(el('helm', scene, isTenant ? 'pale' : '', rect(L.helm.x, L.helm.y, L.helm.w, L.helm.h, s.helm === 'failed' ? 'box box-err' : s.helm === 'ready' ? 'box box-ok' : 'box box-proc'),
    text(mid(L.helm)[0], L.helm.y + 17, 'HelmRelease', 'dx-small', 0, 'middle'),
    text(mid(L.helm)[0], L.helm.y + 31, 'postgres-reports', 'dx-mono dx-small', 0, 'middle'),
    text(mid(L.helm)[0], L.helm.y + 47, t(helm.text), helm.err ? 'dx-small dx-errt' : 'dx-small dx-muted', 0, 'middle')));
  const cnpg = doing('cnpg', s, isTenant);
  g.append(el('cnpg', scene, isTenant ? 'pale' : '', rect(L.cnpg.x, L.cnpg.y, L.cnpg.w, L.cnpg.h, s.pods.some((p) => !p.ok) ? 'box box-warn' : 'box box-proc'),
    text(mid(L.cnpg)[0], L.cnpg.y + 24, v.narrow ? 'CloudNativePG' : t(bi('оператор CloudNativePG', 'CloudNativePG operator')), 'dx-small', 0, 'middle'),
    text(mid(L.cnpg)[0], L.cnpg.y + 41, t(cnpg.text), cnpg.err ? 'dx-small dx-errt' : 'dx-small dx-muted', 0, 'middle')));
  // the tenants
  for (const who of ['academy', 'teama'] as const) {
    const b = L[who];
    const hit = s.pods.some((p) => p.tenant === who && !p.ok) || (who === 'academy' && s.order === 'refused') || (s.hook?.tenant === who && s.hook.st === 'refused');
    g.append(el(who, scene, '', rect(b.x, b.y, b.w, b.h, hit ? 'box box-err' : 'box box-ns'),
      text(b.x + 12, b.y + 22, who === 'academy' ? t(bi('тенант academy', 'the academy tenant')) : t(bi('дочерний тенант teama', 'child tenant teama')), 'dx-big'),
      text(b.x + 12, b.y + 38, who === 'academy' ? 'tenant-academy' : 'tenant-academy-teama', 'dx-mono dx-small dx-muted')));
    bars(g, b, s, who, v.narrow);
    const pods = s.pods.filter((p) => p.tenant === who);
    const w = (b.w - 24 - 2 * 6) / 3;
    // Full pod names need about 120 px; a narrower slot shows the name without the «postgres-» prefix.
    const short = w < 120;
    pods.forEach((p, i) => {
      const x = b.x + 12 + i * (w + 6);
      const y = b.y + b.h - 44;
      g.append(el(`pod-${p.name}`, scene, 'dx-pop', rect(x, y, w, 32, p.ok ? 'box box-ok' : 'box box-err', 4),
        text(x + w / 2, y + 20, short ? p.name.replace('postgres-', '') : p.name, 'dx-mono dx-small', 0, 'middle')));
    });
  }
  if (s.at && s.card) {
    const pos = (spot: Spot): Pt => (spot === 'academy' || spot === 'teama' ? [mid(L[spot])[0], L[spot].y + L[spot].h - 70] : [mid(L[spot])[0], L[spot].y + L[spot].h + (v.narrow ? 2 : 16)]);
    const envW = s.at === 'teama' || s.from === 'teama' ? Math.min(180, L.teama.w - 20) : v.narrow ? 150 : 180;
    g.append(mover(s.from ? pos(s.from) : undefined, pos(s.at), { narrow: v.narrow, p: v.p, animate: v.animate }, envelope(s.card, refused && (s.at === 'academy' || s.at === 'teama' || s.order === 'refused') ? 'kill' : '', envW)));
  }
}

export const quotaScene: Scene<QuotaState> = {
  id: 'cozy.x.c1-quota',
  title: bi('Квота тенанта', 'The tenant quota'),
  summary: bi(
    'Шкалы показывают квоту тенанта academy и его дочернего тенанта teama: процессор, память и хранилище. Сиреневая часть выдана дочерним тенантам, зелёная занята приложениями, серая свободна. Заказ идёт от администратора к cozystack-api, затем к HelmRelease и к оператору, и на схеме видно, где его остановят: при создании объекта или позже, у пода, и что при этом покажет kubectl.',
    'The bars show the quota of the academy tenant and of its child tenant teama: CPU, memory and storage. The lilac part is given to child tenants, the green part is used by applications, the gray part is free. An order goes from the administrator to cozystack-api, then to the HelmRelease and to the operator, and the diagram shows where it is stopped, at the creation of the object or later at a pod, and what kubectl shows then.',
  ),
  legend: [
    { cls: 'sw-given', text: bi('Сиреневое: выдано дочерним тенантам, а на шкале хранилища занято томами teama', 'Lilac: given to child tenants, and on the storage bar used by teama’s volumes') },
    { cls: 'sw-run', text: bi('Зелёное: занято приложениями тенанта', 'Green: used by the tenant’s applications') },
    { cls: 'sw-hook', text: bi('Пунктир: под служебного задания чарта, пока оно работает', 'Dashed: the pod of the chart’s helper job while it runs') },
    { cls: 'sw-idle', text: bi('Серое: свободно', 'Grey: free') },
    { cls: 'sw-err', text: bi('Красное: под или объект, который квота не пропустила', 'Red: a pod or an object the quota did not let in') },
  ],
  knobs: [
    {
      id: 'order', label: bi('Что заказывают', 'What is ordered'), kind: 'choice', default: 'postgres', group: bi('Заказ', 'The order'),
      options: [{ id: 'postgres', label: bi('базу Postgres reports', 'the reports Postgres database') }, { id: 'tenant', label: bi('дочерний тенант sandbox', 'the child tenant sandbox') }],
    },
    {
      id: 'where', label: bi('В каком тенанте заказывают базу', 'Which tenant the database is ordered in'), kind: 'choice', default: 'academy', group: bi('Заказ', 'The order'),
      options: [{ id: 'academy', label: bi('в academy', 'in academy') }, { id: 'teama', label: bi('в дочернем teama', 'in the child teama') }],
      when: (p) => p.order !== 'tenant',
    },
    { id: 'replicas', label: bi('Сколько экземпляров PostgreSQL (replicas)', 'How many PostgreSQL instances (replicas)'), kind: 'range', default: 2, min: 1, max: 3, step: 1, group: bi('Заказ', 'The order'), when: (p) => p.order !== 'tenant' },
    {
      id: 'preset', label: bi('Размер экземпляра (resourcesPreset)', 'Instance size (resourcesPreset)'), kind: 'choice', default: 't1.small', group: bi('Заказ', 'The order'),
      options: Object.entries(PRESETS).map(([id, x]) => ({ id, label: bi(`${id}: ${cpuQ(x.cpu)} CPU, ${memQ(x.mem)}`, `${id}: ${cpuQ(x.cpu)} CPU, ${memQ(x.mem)}`) })),
      when: (p) => p.order !== 'tenant',
    },
    { id: 'childCpu', label: bi('Квота процессора дочернего тенанта sandbox', 'CPU quota of the child tenant sandbox'), kind: 'range', default: 6, min: 1, max: 8, step: 1, group: bi('Заказ', 'The order'), when: (p) => p.order === 'tenant' },
  ],
  breaks: [
    { id: 'child-grew', label: bi('Суперадминистратор academy увеличил квоту дочернего тенанта teama с 2 до 6 процессоров и с 4 до 8 ГиБ памяти', 'A super-admin of academy raised the quota of the child tenant teama from 2 to 6 CPUs and from 4 to 8 GiB of memory') },
    { id: 'own-full', label: bi('Кэш Redis cache, бакет artifacts и машина billing уже заняли в academy ещё 4,6 процессора', 'The Redis cache, the bucket artifacts and the billing VM already use another 4.6 CPUs in academy') },
  ],
  exclusiveBreaks: bi('ничего не сломано', 'nothing broken'),
  asks: [
    {
      id: 'child-grew',
      prompt: bi(
        'Квоту дочернего тенанта teama увеличили с 2 до 6 процессоров. У academy квота 8 процессоров, и база orders уже занимает 1 процессор. Администратор заказывает в academy Postgres reports из двух экземпляров t1.small, по 1 процессору на экземпляр. Что произойдёт?',
        'The quota of the child tenant teama was raised from 2 to 6 CPUs. Academy has a quota of 8 CPUs, and the orders database already uses 1 CPU. The administrator orders the reports Postgres database of two t1.small instances, 1 CPU each, in academy. What happens?',
      ),
      options: [
        { id: 'create', text: bi('cozystack-api сразу отклонит заказ с сообщением о квоте', 'cozystack-api rejects the order at once with a quota message') },
        { id: 'second', text: bi('Первый экземпляр запустится, а под второго квота не пропустит', 'The first instance starts, and the quota does not let the second one’s pod in') },
        { id: 'first', text: bi('Квота не пропустит ни одного пода', 'The quota lets no pod in') },
        { id: 'none', text: bi('Оба экземпляра запустятся, потому что 1 + 2 меньше 8', 'Both instances start, because 1 + 2 is less than 8') },
      ],
      trigger: (c, p) => c.kind === 'break' && c.id === 'child-grew' && c.on && p.order === 'postgres' && p.where === 'academy' && Number(p.replicas) === 2 && p.preset === 't1.small',
      resolve: (frames) => {
        const s = frames[frames.length - 1].state as QuotaState;
        if (s.order === 'refused') return 'create';
        const ok = s.pods.filter((x) => x.ok).length;
        return s.pods.every((x) => x.ok) ? 'none' : ok === 0 ? 'first' : 'second';
      },
      why: bi('Собственным приложениям academy остаётся квота без выданного дочерним тенантам: 8 − 6 = 2 процессора, и orders занимает из них 1. Первый под в оставшийся процессор помещается, второму места нет. Квота проверяет каждый под в момент его создания, поэтому заказ может остановиться на середине.', 'Academy’s own applications keep the quota minus what the children got: 8 − 6 = 2 CPUs, and the orders database uses 1 of them. The first pod fits into the remaining CPU, and there is no room for the second. The quota checks every pod when it is created, so an order can stop halfway.'),
    },
    {
      id: 'own-full',
      prompt: bi(
        'Кроме базы orders, в academy уже работают кэш Redis cache, бакет artifacts и машина billing, всего 5,6 процессора лимитов, а дочернему тенанту teama выдано 2 из 8 процессоров. Администратор заказывает в academy Postgres reports из двух экземпляров t1.small, по 1 процессору на экземпляр. Что произойдёт?',
        'Besides the orders database, academy already runs the Redis cache, the bucket artifacts and the billing VM, 5.6 CPUs in limits in all, and the child tenant teama got 2 of the 8 CPUs. The administrator orders the reports Postgres database of two t1.small instances, 1 CPU each, in academy. What happens?',
      ),
      options: [
        { id: 'create', text: bi('cozystack-api сразу отклонит заказ с сообщением о квоте', 'cozystack-api rejects the order at once with a quota message') },
        { id: 'second', text: bi('Первый экземпляр запустится, а под второго квота не пропустит', 'The first instance starts, and the quota does not let the second one’s pod in') },
        { id: 'first', text: bi('Квота не пропустит ни одного пода', 'The quota lets no pod in') },
        { id: 'none', text: bi('Оба экземпляра запустятся, потому что в tenant-quota ещё 2,4 процессора', 'Both instances start, because tenant-quota still has 2.4 CPUs') },
      ],
      trigger: (c, p) => c.kind === 'break' && c.id === 'own-full' && c.on && p.order === 'postgres' && p.where === 'academy' && Number(p.replicas) === 2 && p.preset === 't1.small',
      resolve: (frames) => {
        const s = frames[frames.length - 1].state as QuotaState;
        if (s.order === 'refused') return 'create';
        const ok = s.pods.filter((x) => x.ok).length;
        return s.pods.every((x) => x.ok) ? 'none' : ok === 0 ? 'first' : 'second';
      },
      why: bi('Поды academy ограничивает и tenant-quota-allocated, где предел уже уменьшен на квоту teama: 8 − 2 = 6 процессоров, и 5,6 из них заняты. Остаётся 0,4 процессора, а первому поду нужен целый, поэтому квота не пропускает даже его, хотя cozystack-api заказ принял.', 'Academy’s pods are also bounded by tenant-quota-allocated, whose limit is already reduced by teama’s quota: 8 − 2 = 6 CPUs, and 5.6 of them are used. That leaves 0.4 CPU, while the first pod needs a whole one, so the quota does not let even it in, although cozystack-api accepted the order.'),
    },
    {
      id: 'tenant',
      prompt: bi(
        'Суперадминистратор academy создаёт дочерний тенант sandbox и просит для него 6 из 8 процессоров academy, хотя 2 процессора уже выданы teama, а база orders занимает ещё 1. Что ответит платформа?',
        'A super-admin of academy creates the child tenant sandbox and asks for 6 of academy’s 8 CPUs for it, although 2 CPUs are already given to teama and the orders database uses 1 more. What will the platform respond?',
      ),
      options: [
        { id: 'refused', text: bi('cozystack-api отклонит объект сразу и назовёт остаток квоты', 'cozystack-api rejects the object at once and names what is left of the quota') },
        { id: 'accepted', text: bi('Тенант создастся, а его поды не пройдут квоту позже', 'The tenant is created, and its pods fail the quota later') },
        { id: 'shrink', text: bi('Тенант создастся, а квоту teama платформа уменьшит', 'The tenant is created, and the platform reduces teama’s quota') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'order' && c.value === 'tenant' && Number(p.childCpu) === 6,
      resolve: (frames) => ((frames[frames.length - 1].state as QuotaState).order === 'refused' ? 'refused' : 'accepted'),
      why: bi('cozystack-api проверяет квоту дочернего тенанта при создании: остаток равен квоте родителя без выданного дочерним тенантам и без занятого его собственными приложениями. Здесь это 8 − 2 − 1 = 5, а запрошено 6, поэтому объект не создаётся вовсе.', 'cozystack-api checks a child tenant’s quota at creation: what is left is the parent’s quota minus what the children got and minus what its own applications use. Here that is 8 − 2 − 1 = 5, while 6 was asked for, so the object is never created.'),
    },
  ],
  cards: {
    admin: { title: bi('Кто заказывает', 'Who orders'), what: bi('Администратор тенанта academy заказывает приложения, а дочерний тенант создаёт только суперадминистратор. Права родителя действуют и в дочернем тенанте teama.', 'The administrator of the academy tenant orders applications, while only a super-admin creates a child tenant. The parent’s permissions also hold in the child tenant teama.'), who: bi('Заказ подаёт участник команды из группы `tenant-academy-admin` или `tenant-academy-super-admin`.', 'The order comes from a team member in the `tenant-academy-admin` group or `tenant-academy-super-admin`.'), see: 'kubectl auth can-i create postgreses.apps.cozystack.io -n tenant-academy' },
    api: { title: 'cozystack-api', what: bi('API-сервер приложений Cozystack. Приложение он принимает без проверки квоты, а дочерний тенант проверяет сразу: остаток родителя должен вместить запрошенное.', 'The API server of Cozystack applications. It accepts an application without checking the quota, but checks a child tenant at once: the parent’s remainder must hold what is asked for.'), who: bi('Его устанавливает и обслуживает платформа в пространстве имён `cozy-system`.', 'The platform installs and runs it in the `cozy-system` namespace.'), see: 'kubectl get tenants.apps.cozystack.io -n tenant-academy' },
    helm: { title: 'HelmRelease postgres-reports', what: bi('По объекту reports cozystack-api создаёт HelmRelease, и контроллер Helm устанавливает по нему чарт postgres: создаёт объект Cluster, ждёт его готовности не дольше 10 минут, а после установки запускает служебные задания чарта, например `postgres-reports-init-job`. Если Cluster не собрался или под задания не прошёл квоту, установка завершается ошибкой, и условия Ready и Released становятся False.', 'From the object reports cozystack-api creates a HelmRelease, and the Helm controller installs the postgres chart from it: it creates the Cluster object, waits up to 10 minutes for it to become ready, and after the install starts the chart’s helper jobs, such as `postgres-reports-init-job`. If the Cluster does not come up or the job’s pod does not fit in the quota, the install fails, and the Ready and Released conditions become False.'), who: bi('HelmRelease создаёт cozystack-api, а устанавливает чарт контроллер Helm платформы. Прочитать HelmRelease может только администратор платформы, команде его состояние показывают условия приложения.', 'cozystack-api creates the HelmRelease, and the platform’s Helm controller installs the chart. Only a platform administrator can read the HelmRelease; the team sees its state in the application’s conditions.'), see: "kubectl get postgreses.apps.cozystack.io reports -o jsonpath='{.status.conditions}'" },
    cnpg: { title: bi('Оператор CloudNativePG', 'The CloudNativePG operator'), what: bi('Оператор создаёт задания и поды экземпляров по объекту Cluster. В этот момент Kubernetes сверяет под с ResourceQuota тенанта, и отказ оператор видит как ошибку создания пода.', 'Creates the jobs and instance pods from the Cluster object. This is the moment Kubernetes checks the pod against the tenant’s ResourceQuota, and the operator sees a rejection as a pod creation error.'), who: bi('Оператор устанавливает и обслуживает платформа.', 'The platform installs and runs the operator.'), see: 'kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-reports' },
    academy: { title: bi('Тенант academy', 'The academy tenant'), what: bi('Квота тенанта из `spec.resourceQuotas` превращается в ResourceQuota `tenant-quota`. Пока у тенанта есть дочерние тенанты, его собственные поды ограничивает ещё и `tenant-quota-allocated`, то есть квота без выданного дочерним тенантам.', 'The tenant quota from `spec.resourceQuotas` becomes the `tenant-quota` ResourceQuota. While the tenant has child tenants, its own pods are also bounded by `tenant-quota-allocated`, the quota minus what the child tenants got.'), who: bi('Обе квоты создаёт Cozystack по объекту Tenant.', 'Cozystack creates both quotas from the Tenant object.'), see: 'kubectl get resourcequota -n tenant-academy' },
    teama: { title: bi('Дочерний тенант teama', 'Child tenant teama'), what: bi('Его квота вычтена из квоты academy. Поды в teama проверяет его собственная `tenant-quota`, и их расход не трогает остаток родителя по процессору и памяти, которые teama ограничил сам. Хранилище teama не ограничил, поэтому его `tenant-quota-allocated` берёт хранилище из общего запаса academy.', 'Its quota is taken out of academy’s. Pods in teama are checked by its own `tenant-quota`, and what they use does not touch the parent’s remainder of CPU and memory, which teama bounds itself. The teama tenant does not bound storage, so its `tenant-quota-allocated` takes storage from academy’s shared pool.'), who: bi('Дочерний тенант создаёт суперадминистратор academy, и он же меняет его квоту.', 'A super-admin of academy creates the child tenant and changes its quota.'), see: 'kubectl get resourcequota -n tenant-academy-teama' },
    sandbox: { title: bi('Дочерний тенант sandbox', 'Child tenant sandbox'), what: bi('Sandbox — новый дочерний тенант, и его квота процессора сразу ушла из остатка academy.', 'This is the new child tenant, and its CPU quota left academy’s remainder at once.'), who: bi('Этот тенант создаёт суперадминистратор academy.', 'A super-admin of academy creates this tenant.'), see: 'kubectl get tenants.apps.cozystack.io -n tenant-academy' },
    'academy-cpu': { title: bi('Процессор academy', 'Academy’s CPU'), what: bi('Шкала показывает лимиты процессора всех подов тенанта вместе. Для приложений с пресетами платформа ставит запрос процессора в десятую часть лимита, но у других контейнеров запросы бывают иными. Чаще всего тенанту первой перестаёт хватать квоты по лимитам.', 'The bar shows the CPU limits of all the tenant’s pods together. For applications with presets the platform sets the CPU request to a tenth of the limit, but other containers may have other requests, and most often the limits are the first part of the quota a tenant runs out of.'), whoLabel: bi('Кто считает', 'Who counts it'), who: bi('Расход считает Kubernetes по ResourceQuota тенанта, когда создаётся каждый под или том.', 'Kubernetes counts the use by the tenant’s ResourceQuota whenever a pod or a volume is created.'), see: 'kubectl describe resourcequota -n tenant-academy' },
    'academy-mem': { title: bi('Память academy', 'Academy’s memory'), what: bi('Шкала показывает лимиты памяти всех подов тенанта вместе, а запросы памяти у них равны лимитам.', 'The bar shows the memory limits of all the tenant’s pods together, and their memory requests equal the limits.'), whoLabel: bi('Кто считает', 'Who counts it'), who: bi('Расход считает Kubernetes по ResourceQuota тенанта, когда создаётся каждый под или том.', 'Kubernetes counts the use by the tenant’s ResourceQuota whenever a pod or a volume is created.'), see: 'kubectl describe resourcequota -n tenant-academy' },
    'academy-sto': { title: bi('Хранилище academy', 'Academy’s storage'), what: bi('Шкала показывает сумму размеров заявок на тома. Каждый экземпляр Postgres получает свой том размера `size`. Тома дочернего тенанта teama тоже расходуют это хранилище, потому что teama своей квоты на хранилище не задал: на шкале они сиреневые, а в выводе kubectl их объём вычтен из предела `tenant-quota-allocated` тенанта academy.', 'The bar shows the sum of the volume claims’ sizes. Every Postgres instance gets its own volume of size `size`. The volumes of the child tenant teama use this storage too, because teama sets no storage quota of its own: on the bar they are lilac, and in the kubectl output their size is taken off academy’s `tenant-quota-allocated` limit.'), whoLabel: bi('Кто считает', 'Who counts it'), who: bi('Расход считает Kubernetes по ResourceQuota тенанта, когда создаётся каждый под или том.', 'Kubernetes counts the use by the tenant’s ResourceQuota whenever a pod or a volume is created.'), see: 'kubectl describe resourcequota -n tenant-academy' },
    'teama-cpu': { title: bi('Процессор teama', 'Teama’s CPU'), what: bi('Шкала показывает квоту процессора дочернего тенанта, выданную ему из квоты academy.', 'The bar shows the child tenant’s CPU quota, given to it out of academy’s.'), whoLabel: bi('Кто считает', 'Who counts it'), who: bi('Расход считает Kubernetes по ResourceQuota тенанта, когда создаётся каждый под или том.', 'Kubernetes counts the use by the tenant’s ResourceQuota whenever a pod or a volume is created.'), see: 'kubectl describe resourcequota -n tenant-academy-teama' },
    'teama-mem': { title: bi('Память teama', 'Teama’s memory'), what: bi('Шкала показывает квоту памяти дочернего тенанта, выданную ему из квоты academy.', 'The bar shows the child tenant’s memory quota, given to it out of academy’s.'), whoLabel: bi('Кто считает', 'Who counts it'), who: bi('Расход считает Kubernetes по ResourceQuota тенанта, когда создаётся каждый под или том.', 'Kubernetes counts the use by the tenant’s ResourceQuota whenever a pod or a volume is created.'), see: 'kubectl describe resourcequota -n tenant-academy-teama' },
    'pod-postgres-reports-1': { title: 'postgres-reports-1', what: bi('Первый экземпляр базы reports. Перед ним работает под задания initdb, который квота проверяет так же, как сам экземпляр.', 'The first instance of the reports database. The initdb job’s pod runs before it, and the quota checks that pod just like the instance itself.'), who: bi('Этот под создаёт оператор CloudNativePG.', 'The CloudNativePG operator creates this pod.'), see: 'kubectl get pods -n tenant-academy' },
    'pod-postgres-reports-2': { title: 'postgres-reports-2', what: bi('Реплика базы reports. Перед ней работает под задания join, который копирует данные с основного экземпляра.', 'A replica of the reports database. The join job’s pod runs before it and copies the data from the primary.'), who: bi('Этот под создаёт оператор CloudNativePG.', 'The CloudNativePG operator creates this pod.'), see: 'kubectl get pods -n tenant-academy' },
    'pod-postgres-reports-3': { title: 'postgres-reports-3', what: bi('Вторая реплика базы reports.', 'The second replica of the reports database.'), who: bi('Этот под создаёт оператор CloudNativePG.', 'The CloudNativePG operator creates this pod.'), see: 'kubectl get pods -n tenant-academy' },
  },
  size: (narrow) => (narrow ? NARROW.size : WIDE.size),
  // After a knob or a break changes, the model shows the step where the order stops or completes.
  jump(_c, frames) {
    const stop = frames.findIndex((f) => f.id === 'refused' || f.id.startsWith('refused-'));
    return stop >= 0 ? stop : frames.length - 1;
  },
  done: bi('Заказ прошёл до конца. Смените размер экземпляра или их число, закажите дочерний тенант или включите поломку в разделе «Сломать».', 'The order went all the way. Change the instance size or count, order a child tenant, or turn on a failure under “Break it”.'),
  // The completion line follows the outcome of the run the learner looks at.
  doneFor(frames) {
    const last = frames[frames.length - 1].state;
    if (last.order === 'refused') return { ok: false, text: bi('Тенант sandbox не создан: cozystack-api отклонил его при создании и назвал остаток квоты academy. Уменьшите квоту sandbox до остатка или верните заказ базы.', 'The sandbox tenant was not created: cozystack-api rejected it at creation and named what is left of academy’s quota. Lower the quota of sandbox to the remainder or go back to the database order.') };
    if (last.sandbox) return { ok: true, text: bi('Тенант sandbox создан, и его квота ушла из остатка academy. Закажите теперь базу в academy и посмотрите, сколько ей осталось.', 'The sandbox tenant was created, and its quota left academy’s remainder. Now order the database in academy and see how much is left for it.') };
    const bad = last.pods.find((x) => !x.ok);
    if (bad) return { ok: false, text: bi(`Заказ остановился на поде ${bad.name}: квота не пропустила его, а через 10 минут установка завершилась ошибкой. Найдите строку \`exceeded quota\` в событиях под схемой.`, `The order stopped at pod ${bad.name}: the quota did not let it in, and after 10 minutes the install failed. Find the \`exceeded quota\` line in the events under the diagram.`) };
    if (last.hook?.st === 'refused') return { ok: false, text: bi('Экземпляры базы работают, но под служебного задания init-job не прошёл квоту, и установка завершилась ошибкой. Найдите строку `exceeded quota` в событиях под схемой и оставьте в квоте ещё один процессор.', 'The database instances run, but the pod of the init job did not fit in the quota, and the install failed. Find the `exceeded quota` line in the events under the diagram and leave one more CPU in the quota.') };
    return null;
  },
  cardUnderStage: true,
  compactPhone: true,
  scrollOnPhone: true,
  run: quotaRun,
  draw: (g, f, v) => draw(g, f, v),
  below(f) {
    const s = f.state;
    // The stop block above already prints the refused command: it is not repeated here.
    const lines = f.stop && f.stop.tool.startsWith(s.out[0] ?? '\u0000') ? [] : s.conditions.length && !s.out.length ? [] : s.out;
    const cond = s.conditions.length ? [`$ kubectl get postgreses.apps.cozystack.io -n ${s.ns ?? 'tenant-academy'} reports -o jsonpath='{range .status.conditions[*]}…{end}'`, ...s.conditions] : [];
    const all = [...lines, ...(lines.length && cond.length ? [''] : []), ...cond];
    if (!all.length) return null;
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что покажет kubectl', 'What kubectl shows'))), h('pre.dx-term.dx-wrap', {}, all.join('\n')));
  },
  delta(_prev, next, c) {
    const last = next[next.length - 1].state;
    const verdict = last.order === 'refused'
      ? bi('Теперь заказ останавливается при создании объекта.', 'Now the order stops at the creation of the object.')
      : last.pods.some((x) => !x.ok)
        ? passedDelta(last.pods.filter((x) => x.ok).length, last.pods.length)
        : last.hook?.st === 'refused'
          ? (last.pods.length === 1
            ? bi('Теперь экземпляр проходит квоту, а под служебного задания чарта — нет.', 'Now the instance passes the quota, but the pod of the chart’s helper job does not.')
            : bi('Теперь экземпляры проходят квоту, а под служебного задания чарта — нет.', 'Now the instances fit in the quota, but the pod of the chart’s helper job does not.'))
          : bi('Теперь заказ проходит квоту целиком.', 'Now the whole order passes the quota.');
    if (c.kind === 'param' || c.kind === 'break') return verdict;
    return null;
  },
};

/** «Квота не пропустила ни одного пода», «квоту прошёл 1 под из 2». */
function passedDelta(ok: number, all: number): Bi {
  if (ok === 0) return bi('Теперь квота не пропускает ни одного пода, и заказ останавливается на первом.', 'Now the quota lets no pod in, and the order stops at the first one.');
  const ru = ok === 1 ? `квоту проходит 1 под из ${all}` : `квоту проходят ${ok} пода из ${all}`;
  return bi(`Теперь ${ru}, и заказ останавливается на следующем поде.`, `Now ${ok} of ${all} pods fit in the quota, and the order stops at the next pod.`);
}

// `draw` needs the scene for its cards; keep one reference.
const scene = quotaScene;
