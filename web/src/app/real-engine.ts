// The learner's choice of Kubernetes engine in lesson terminals: the
// simulator (kube-lite, the default), the real cluster in the tab
// (kube.wasm and a worker node in the RV64 emulator, tab-cluster.ts) or a
// real kuberoot cluster on the company's server (serverlab/cluster.ts),
// when the site has a server lab. The choice is remembered per learner; the
// tab's cluster is offered only where the browser can run it, the server's
// only where the site has a lab, and switching back always works.

import { bi, t, type Bi } from '../core/i18n';
import { store } from '../core/store';
import type { CmdContext, Facts, RealSupport, ShellCommand, Task } from '../core/types';
import { missingImages, realNodeName } from '../engine/kube-lite/real-facts';
import type { SimMachine } from '../engine/terminal/shell';
import type { TabCluster } from '../engine/kube-wasm/tab-cluster';
import type { ServerCluster } from '../engine/serverlab/cluster';
import type { K8sSetup } from '../engine/kube-lite/state';

export type K8sEngine = 'sim' | 'real' | 'server';
/** A real cluster behind a lesson terminal: the tab's or the company's server's. */
export type RealCluster = TabCluster | ServerCluster;
/** Is this engine a real cluster (the tab's or the server's)? */
export const isReal = (e: K8sEngine) => e !== 'sim';
/** Measured in headless Chromium (k8s-tab-repl.mjs): an extra worker's boot until Ready, and its share of the tab's memory. */
const WORKER_BOOT_MIN = 7;
const WORKER_GB = 2.4;
const PREF = 'pref:k8s-engine';
let pref: K8sEngine = 'sim';
let loaded: Promise<K8sEngine> | undefined;
const listeners = new Set<(e: K8sEngine) => void>();

export function loadEnginePref(): Promise<K8sEngine> {
  // 'server' stays even before the site's lab is known: a terminal without a lab falls back to the simulator.
  loaded ??= store.getKV<K8sEngine>(PREF).then((v) => (pref = v === 'real' && realCapability().ok ? 'real' : v === 'server' ? 'server' : 'sim'));
  return loaded;
}
export const enginePref = () => pref;
export function setEnginePref(e: K8sEngine) {
  pref = e;
  loaded = Promise.resolve(e);
  void store.setKV(PREF, e);
  for (const fn of listeners) fn(e);
}
export function onEnginePref(fn: (e: K8sEngine) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const ENGINE_L = {
  sim: bi('Симулятор', 'Simulator'),
  real: bi('Настоящий кластер во вкладке', 'Real cluster in the tab'),
  server: bi('На сервере компании', 'On the company’s server'),
  serverCost: bi(
    'Кластер на сервере компании состоит из настоящих узлов kuberoot в вашем учебном пространстве: в их виртуальных машинах работают API-сервер, планировщик и контроллеры Kubernetes 1.37, kubelet и containerd. Команды kubectl и helm выполняются на машине learner в том же пространстве. Первый запуск занимает две-три минуты, а если пространством долго не пользоваться, оно удаляется само. Кластер один на все упражнения: когда вы переносите его в другое упражнение, он возвращается к началу этого упражнения.',
    'The cluster on the company’s server is made of real kuberoot nodes in your learning space: their virtual machines run the API server, scheduler and controllers of Kubernetes 1.37, the kubelet and containerd. kubectl and helm run on the space’s learner machine. The first start takes two or three minutes, and the space removes itself after a long idle time. There is one cluster for all exercises: when you move it to another exercise, it returns to that exercise’s start.',
  ),
  serverStart: bi('Запустить кластер на сервере', 'Start the cluster on the server'),
  serverStarting: bi('Сервер компании готовит учебное пространство с кластером…', 'The server is preparing the space with the cluster…'),
  serverFailed: bi('Кластер на сервере компании не запустился. Задания по-прежнему можно выполнить в симуляторе.', 'The cluster on the server did not start. The tasks can still be done in the simulator.'),
  choose: bi('Где выполнять задания', 'Where to run the tasks'),
  cost: bi(
    'Настоящий кластер работает прямо в этой вкладке: это kube-apiserver, планировщик и контроллеры Kubernetes 1.37 и рабочий узел с kubelet и containerd в эмуляторе процессора RISC-V. При первом запуске браузер скачает около 150 МБ, а в следующий раз возьмёт почти всё из своего кэша. Вкладка займёт около 3 ГБ памяти. Команды kubectl начнут работать секунд через десять, узел подключится к кластеру примерно через минуту, а каждый новый под запускается несколько минут, потому что эмулятор медленнее настоящего компьютера. Кластер один на вкладку: упражнения урока пользуются им по очереди, и когда вы переносите его в другое упражнение, он возвращается к началу этого упражнения.',
    'The real cluster runs in this very tab: the kube-apiserver, scheduler and controllers of Kubernetes 1.37 and a worker node with a kubelet and containerd in a RISC-V processor emulator. The first start downloads about 150 MB; next time the browser takes almost everything from its cache. The tab takes about 3 GB of memory. kubectl works after about ten seconds, the node joins the cluster in about a minute, and every new pod takes a few minutes to start, because the emulator is slower than a real computer. There is one cluster per tab: the exercises of the lesson take turns with it, and when you move it to another exercise it returns to that exercise’s start.',
  ),
  start: bi('Запустить настоящий кластер', 'Start the real cluster'),
  back: bi('Вернуться в симулятор', 'Back to the simulator'),
  take: bi('Перенести кластер в это упражнение', 'Move the cluster to this exercise'),
  busy: bi('Настоящий кластер сейчас занят другим упражнением этой страницы. Если перенести его сюда, он вернётся к началу этого упражнения, а то упражнение придётся начать заново.', 'The real cluster is busy with another exercise of this page. Moving it here returns it to the start of this exercise, and the other exercise has to be started again.'),
  starting: bi('Запускаю настоящий кластер…', 'Starting the real cluster…'),
  preparing: bi('Готовлю кластер к упражнению…', 'Preparing the cluster for the exercise…'),
  failed: bi('Настоящий кластер не запустился. Задания по-прежнему можно выполнить в симуляторе.', 'The real cluster did not start. The tasks can still be done in the simulator.'),
  nodeWait: bi('Узел подключается к кластеру, и поды запустятся, когда он ответит', 'The node is joining the cluster, and pods start once it answers'),
  nodeUp: bi('Узел подключился к кластеру и запускает поды', 'The node has joined the cluster and runs pods'),
  simOnly: bi('Только в симуляторе', 'Simulator only'),
  realOnly: bi('Только в настоящем кластере', 'Real cluster only'),
  /** An exercise that needs more than the restored worker node. */
  workers: (n: number) => bi(
    `Этому упражнению нужно ${n} рабочих узла. Первый узел вкладка восстанавливает из снимка, а каждый следующий загружается в своём эмуляторе с нуля, примерно за ${WORKER_BOOT_MIN} минут, и добавляет к памяти вкладки около ${WORKER_GB.toLocaleString('ru')} ГБ. Всего вкладка займёт около ${(3 + (n - 1) * WORKER_GB).toLocaleString('ru')} ГБ, поэтому на компьютере с 8 ГБ памяти лучше закрыть другие программы.`,
    `This exercise needs ${n} worker nodes. The tab restores the first one from its snapshot, and every further one boots from scratch in its own emulator, in about ${WORKER_BOOT_MIN} minutes, adding about ${WORKER_GB} GB to the tab’s memory. The tab then takes about ${3 + (n - 1) * WORKER_GB} GB in all, so on a computer with 8 GB of memory close other programs first.`,
  ),
  needsImages: bi('Нужен набор учебных образов', 'Needs the training image set'),
};

/** Can this browser run the real cluster? `warn` when it may, but memory is unknown. */
export function realCapability(): { ok: boolean; why?: Bi; warn?: Bi } {
  if (typeof window === 'undefined') return { ok: false };
  if (typeof SharedArrayBuffer === 'undefined' || globalThis.crossOriginIsolated !== true)
    return { ok: false, why: bi('Этот браузер не даёт странице общую память между потоками, а без неё кластер не запустится. Откройте урок в свежем Chrome, Edge или Firefox на компьютере.', 'This browser does not give the page memory shared between threads, and the cluster cannot start without it. Open the lesson in a recent Chrome, Edge or Firefox on a computer.') };
  const nav = navigator as Navigator & { deviceMemory?: number };
  const phone = window.matchMedia?.('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  if (phone) return { ok: false, why: bi('Настоящему кластеру нужен компьютер, потому что на телефоне или планшете вкладке не хватит памяти. Здесь задания выполняются в симуляторе.', 'The real cluster needs a computer: on a phone or a tablet the tab does not get enough memory. Here the tasks run in the simulator.') };
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 8)
    return { ok: false, why: bi('Браузер сообщает, что памяти у этого компьютера меньше 8 ГБ, а вкладке с кластером нужно около 3 ГБ. Задания выполняются в симуляторе.', 'The browser reports less than 8 GB of memory on this computer, and the tab with the cluster needs about 3 GB. The tasks run in the simulator.') };
  if (nav.deviceMemory === undefined)
    return { ok: true, warn: bi('Браузер не сообщает, сколько у компьютера памяти. Если её меньше 8 ГБ, вкладка с кластером может закрыться сама.', 'The browser does not report how much memory the computer has. With less than 8 GB the tab with the cluster may close by itself.') };
  return { ok: true };
}

/** How a task fares on a real engine: runs, runs but its images are missing, or simulator only (with the reason). */
export function taskOnReal(task: Task, engine: K8sEngine = 'real'): { runs: boolean; why?: Bi; missing?: string[] } {
  // Unmarked tasks of a Kubernetes terminal run on the real cluster too: the
  // sweep (scripts/k8s-sweep.mjs) proves them there; a task that cannot run
  // says why with simOnly. On the company's server a task marked onServer
  // runs although the tab cannot run it, and the server has every image.
  const r: RealSupport = task.real ?? {};
  if (engine === 'server') {
    if ('simOnly' in r) return r.onServer === true ? { runs: true } : { runs: false, why: r.onServer?.simOnly ?? r.simOnly };
    return 'onServer' in r && r.onServer ? { runs: false, why: r.onServer.simOnly } : { runs: true };
  }
  if ('simOnly' in r) return { runs: false, why: r.simOnly };
  if ('realOnly' in r && r.serverOnly) return { runs: false, why: r.realOnly };
  const missing = missingImages(r.images);
  return missing.length ? { runs: true, missing } : { runs: true };
}

/** How a task fares on the simulator: it runs unless it needs the real API (realOnly, with the reason). */
export function taskOnSim(task: Task): { runs: boolean; why?: Bi } {
  const r: RealSupport = task.real ?? {};
  return 'realOnly' in r ? { runs: false, why: r.realOnly } : { runs: true };
}

/** Does this task run on the engine the terminal uses now? */
export const taskRunsOn = (task: Task, engine: K8sEngine): boolean => (engine === 'sim' ? taskOnSim(task).runs : taskOnReal(task, engine).runs);

/** Does a terminal offer the real cluster at all (the tab's, or with engine 'server' the server's)? */
export const offersReal = (tasks: Task[], k8s: unknown, engine: K8sEngine = 'real') => !!k8s && tasks.some((x) => taskOnReal(x, engine).runs);

// ── the terminal on the real cluster ──

const FILE_FLAGS = new Set(['-f', '--filename', '--from-file', '--from-env-file', '-k', '--kustomize', '--client-certificate', '--client-key', '--certificate-authority']);

/** Paths the Go side resolves from its working directory, "/". */
const goPath = (p: string) => (p.startsWith('/') ? p : `/${p}`).replace(/\/\.\//g, '/');

/** Copies the files a kubectl or helm line names from the simulated machine to the cluster's side: kube.wasm's file system, or the server's client machine. */
function stageFiles(args: string[], ctx: CmdContext, cluster: RealCluster): void {
  // kube.wasm resolves paths from "/"; the server's client runs in its own work directory, so a path stays as typed.
  const at = (p: string) => (cluster.kind === 'server' ? p : goPath(p));
  const stage = (value: string, flag: string) => {
    if (value === '-' || /^https?:\/\//.test(value)) return;
    // --from-file=key=path names its file after the key.
    const path = flag === '--from-file' && /^[^/=]+=/.test(value) ? value.slice(value.indexOf('=') + 1) : value;
    const copy = (p: string) => {
      const st = ctx.fs.stat(ctx.fs.resolve(p));
      if (!st) { cluster.remove(at(p)); return; }
      if (st.type === 'd') {
        for (const name of ctx.fs.readdir(ctx.fs.resolve(p))) copy(`${p.replace(/\/$/, '')}/${name}`);
        return;
      }
      cluster.write(at(p), ctx.fs.readFile(ctx.fs.resolve(p)));
    };
    copy(path);
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const eq = a.indexOf('=');
    if (a.startsWith('--') && eq > 0 && FILE_FLAGS.has(a.slice(0, eq))) stage(a.slice(eq + 1), a.slice(0, eq));
    else if (FILE_FLAGS.has(a) && i + 1 < args.length) stage(args[++i], a);
  }
}

/** Keeps a command that would wait forever (a watch, a follow, a rollout) from blocking the terminal. */
/**
 * kubectl's warning printer is process-wide in kube.wasm (tools/kube-wasm
 * README, "Known limitations"): while a long command such as exec runs, the
 * endpoints controller's deprecation warning lands in its stderr, and a
 * learner's `kubectl exec … -- printenv X` would print it after the value.
 * Kept for commands that are about Endpoints themselves.
 */
const ENDPOINTS_WARNING = /^Warning: v1 Endpoints is deprecated in v1\.33\+; use discovery\.k8s\.io\/v1 EndpointSlice\n?/gm;
export function withoutLeakedWarnings(stderr: string, args: string[]): string {
  if (args.some((a) => /^(endpoints?|ep)(\/|$)/.test(a))) return stderr;
  return stderr.replace(ENDPOINTS_WARNING, '');
}

export function bounded(args: string[]): string[] {
  const own = args.includes('--') ? args.slice(0, args.indexOf('--')) : args;
  const has = (...flags: string[]) => own.some((a) => flags.some((f) => a === f || a.startsWith(`${f}=`)));
  const out = [...own.flatMap((a) => (a === '-it' || a === '-ti' ? ['-i'] : a === '-t' || a === '--tty' ? [] : [a])), ...args.slice(own.length)];
  const sub = out.find((a) => !a.startsWith('-'));
  // Flags go before `--`: what follows is the command run in the container.
  const dash = out.indexOf('--');
  const add = (flag: string) => (dash < 0 ? out.push(flag) : out.splice(out.indexOf('--'), 0, flag));
  if (sub === 'rollout' && out.includes('status') && !has('--timeout')) add('--timeout=5m');
  // delete and drain wait for the pods to go; one kubectl call at a time runs
  // in the tab, so a wait without end would hold every later command too.
  if ((sub === 'delete' || sub === 'drain') && !has('--timeout') && !has('--wait')) add('--timeout=3m');
  if (!has('--request-timeout') && (has('-w', '--watch', '--follow') || (sub === 'logs' && has('-f')) || sub === 'exec' || sub === 'logs')) add('--request-timeout=60s');
  return out;
}

const TRAINER = '\x1b[2m(trainer)\x1b[0m';

const SHORT: Record<string, string> = { po: 'pods', pod: 'pods', deploy: 'deployments', deployment: 'deployments', svc: 'services', service: 'services', cm: 'configmaps', configmap: 'configmaps', secret: 'secrets', ns: 'namespaces', namespace: 'namespaces', sa: 'serviceaccounts', serviceaccount: 'serviceaccounts', rs: 'replicasets', sts: 'statefulsets', ds: 'daemonsets', pvc: 'persistentvolumeclaims', pv: 'persistentvolumes', ing: 'ingresses', netpol: 'networkpolicies', hpa: 'horizontalpodautoscalers', cj: 'cronjobs', job: 'jobs', ep: 'endpoints', no: 'nodes', node: 'nodes', role: 'roles', rolebinding: 'rolebindings', clusterrole: 'clusterroles', clusterrolebinding: 'clusterrolebindings', ev: 'events', sc: 'storageclasses' };
let apiNames: Promise<string[]> | undefined;

/**
 * `kubectl auth can-i VERB TYPE[/NAME]` without --list. kubectl answers "no"
 * with os.Exit(1), which in kube.wasm would end the whole control plane, so
 * the same SelfSubjectAccessReview is created here, under the same identity
 * flags, and answered the way kubectl prints it.
 */
async function canI(args: string[], ctx: CmdContext, cluster: RealCluster): Promise<number> {
  const ident: string[] = [];
  let ns: string | undefined, all = false, quiet = false, sub = '';
  const pos: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const [flag, inline] = a.startsWith('--') && a.includes('=') ? [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)] : [a, undefined];
    const value = () => inline ?? args[++i] ?? '';
    if (['--as', '--as-group', '--as-uid', '--context', '--kubeconfig', '--user', '--cluster'].includes(flag)) ident.push(`${flag}=${value()}`);
    else if (flag === '-n' || flag === '--namespace') ns = value();
    else if (a.startsWith('-n') && a.length > 2) ns = a.slice(2);
    else if (flag === '--subresource') sub = value();
    else if (a === '-A' || a === '--all-namespaces') all = true;
    else if (a === '-q' || a === '--quiet') quiet = true;
    else if (!a.startsWith('-')) pos.push(a);
  }
  const [verb, target] = pos;
  if (!verb || !target) { ctx.err('error: you must specify two arguments: verb resource or verb resource/resourceName.\n'); return 1; }
  let spec: Record<string, unknown>;
  if (target.startsWith('/')) spec = { nonResourceAttributes: { verb, path: target } };
  else {
    const [type, name] = target.split('/');
    apiNames ??= cluster.kubectl(['api-resources', '-o', 'name']).then((r) => r.stdout.split('\n').filter(Boolean));
    const names = await apiNames;
    const want = type.includes('.') ? type : SHORT[type.toLowerCase()] ?? type.toLowerCase();
    const full = type === '*' ? '*' : names.find((n) => n === want || n.split('.')[0] === want) ?? names.find((n) => n.split('.')[0] === `${want}s`) ?? want;
    const [resource, ...group] = full.split('.');
    if (!ns && !all) ns = (await cluster.kubectl([...ident, 'config', 'view', '--minify', '-o', 'jsonpath={..namespace}'])).stdout.trim() || 'default';
    spec = { resourceAttributes: { verb, resource, group: type === '*' ? '*' : group.join('.'), ...(sub ? { subresource: sub } : {}), ...(name ? { name } : {}), ...(all ? {} : { namespace: ns }) } };
  }
  const review = JSON.stringify({ apiVersion: 'authorization.k8s.io/v1', kind: 'SelfSubjectAccessReview', spec });
  const r = await cluster.kubectl([...ident, 'create', '--validate=false', '-f', '-', '-o', 'jsonpath={.status.allowed}'], review);
  if (r.code) { ctx.err(r.stderr); return r.code; }
  const allowed = r.stdout.trim() === 'true';
  if (!quiet) ctx.out(allowed ? 'yes\n' : 'no\n');
  return allowed ? 0 : 1;
}

function realKubectl(cluster: RealCluster): ShellCommand {
  return {
    name: 'kubectl',
    override: true,
    handlesHelp: true,
    summary: bi('Управляет кластером Kubernetes через его API-сервер', 'Controls a Kubernetes cluster through its API server'),
    async run(ctx) {
      const args = ctx.argv.slice(1);
      stageFiles(args, ctx, cluster);
      const words = args.filter((a) => !a.startsWith('-'));
      if (words[0] === 'auth' && words[1] === 'can-i' && !args.includes('--list')) return canI(args.filter((a) => a !== 'auth' && a !== 'can-i'), ctx, cluster);
      if (args[0] === 'edit') {
        // kubectl edit needs an editor process; the terminal's editor edits
        // the object's YAML and the result is applied.
        const { editText } = await import('../engine/terminal/commands/editor');
        const current = await cluster.kubectl(['get', ...args.slice(1), '-o', 'yaml']);
        if (current.code) { ctx.err(current.stderr); return current.code; }
        return editText(ctx, current.stdout, async (text) => {
          const applied = await cluster.kubectl(['apply', '-f', '-'], text);
          if (applied.code) throw new Error(applied.stderr);
          ctx.out(applied.stdout);
        });
      }
      const r = await cluster.kubectl(bounded(args), ctx.stdin);
      if (r.stdout) ctx.out(r.stdout);
      const stderr = withoutLeakedWarnings(r.stderr, args);
      if (stderr) ctx.err(stderr);
      return r.code;
    },
  };
}

const simOnlyCommand = (name: string): ShellCommand => ({
  name,
  override: true,
  summary: bi('Есть только в симуляторе', 'Simulator only'),
  run(ctx) {
    ctx.err(`${TRAINER} ${t(bi(`Команды ${name} в настоящем кластере вкладки нет. Переключите терминал на симулятор, чтобы выполнить её.`, `The real cluster of the tab has no ${name}. Switch the terminal to the simulator to run it.`))}\n`);
    return 127;
  },
});

/**
 * The trainer's `cluster` on the real cluster: `cluster power off|on NODE`
 * holds or resumes a node's emulator (worker-N is the real kuberoot-00000N);
 * everything else it does exists only in the simulator.
 */
function realClusterCommand(cluster: RealCluster): ShellCommand {
  const simOnly = simOnlyCommand('cluster');
  return {
    name: 'cluster',
    override: true,
    summary: bi('Команда тренажёра: выключает и включает узлы', 'The trainer’s command: switches nodes off and on'),
    async run(ctx) {
      const [, sub, state, node] = ctx.argv;
      if (sub === 'ff') {
        // Real time cannot be fast-forwarded: say so, and let a chain such as `cluster ff 6m && kubectl get pods` go on.
        ctx.out(`${TRAINER} ${t(bi('В настоящем кластере время не проматывается: контроллеры и kubelet работают в настоящем времени, поэтому подождите столько, сколько нужно, и посмотрите снова.', 'Time cannot be fast-forwarded on the real cluster: the controllers and the kubelet run in real time, so wait as long as needed and look again.'))}\n`);
        return 0;
      }
      // On the company's server the office's browser and curl, and the users' load, are real too.
      if (cluster.kind === 'server' && (sub === 'open' || sub === 'curl' || sub === 'load')) {
        const r = await cluster.trainer(sub, ctx.argv.slice(2));
        if (r.stdout) ctx.out(r.stdout);
        if (r.stderr) ctx.err(r.stderr);
        return r.code;
      }
      if (sub === 'audit') {
        // The company's server writes its audit log on the control-plane host, which the trainer does not read.
        if (cluster.kind === 'server') {
          ctx.out(`${TRAINER} ${t(bi('Журнал аудита API-сервера компании лежит на её управляющем узле, и тренажёр его не читает. Команда cluster audit работает в симуляторе и в кластере во вкладке браузера.', 'The audit log of the company’s API server is kept on its control-plane host, and the trainer does not read it. cluster audit works on the simulator and on the cluster in the browser tab.'))}\n`);
          return 0;
        }
        for (const line of cluster.audit()) ctx.out(line + '\n');
        return 0;
      }
      if (sub !== 'power' || (state !== 'off' && state !== 'on') || !node) return simOnly.run(ctx);
      try {
        const name = await cluster.power(realNodeName(node), state === 'on');
        ctx.out(`${TRAINER} ${t(state === 'off' ? bi(`Узел ${name} выключен.`, `Node ${name} is off.`) : bi(`Узел ${name} включён.`, `Node ${name} is on.`))}\n`);
        return 0;
      } catch (e) {
        ctx.err(`${TRAINER} ${String((e as Error).message ?? e)}\n`);
        return 1;
      }
    },
  };
}

/** helm on the company's server: the real one on the client machine, with the values files it names. */
function serverHelm(cluster: ServerCluster): ShellCommand {
  return {
    name: 'helm',
    override: true,
    handlesHelp: true,
    summary: bi('Устанавливает и обновляет приложения из чартов Helm', 'Installs and upgrades applications from Helm charts'),
    async run(ctx) {
      const args = ctx.argv.slice(1);
      stageFiles(args.map((a) => (a === '--values' ? '-f' : a.startsWith('--values=') ? `-f=${a.slice(9)}` : a)).flatMap((a) => (a.startsWith('-f=') ? ['-f', a.slice(3)] : [a])), ctx, cluster);
      const r = await cluster.helm(args, ctx.stdin);
      if (r.stdout) ctx.out(r.stdout);
      if (r.stderr) ctx.err(r.stderr);
      return r.code;
    },
  };
}

/** Points a simulated machine's kubectl at the real cluster (the shell, files and pipes stay the machine's). */
export function attachReal(machine: SimMachine, cluster: RealCluster) {
  machine.addLocalCommand(realKubectl(cluster));
  machine.addLocalCommand(cluster.kind === 'server' ? serverHelm(cluster) : simOnlyCommand('helm'));
  machine.addLocalCommand(realClusterCommand(cluster));
}

/** The machine's facts with facts.k8s read from the real cluster. */
export async function realFacts(machine: SimMachine, cluster: RealCluster, o: { reach?: boolean } = {}): Promise<Facts> {
  const [base, k8s] = await Promise.all([machine.facts(), cluster.facts()]);
  if (o.reach) k8s.reach = await cluster.reach();
  return { ...base, k8s };
}

/** Do the checks of these tasks read k8s.reach (the simulator's HTTP probe from pod client)? Then the real cluster runs that probe after every command. */
export const needsReach = (tasks: Task[]) => tasks.some((x) => /\breach\b/.test([x.check.when, ...(x.check.fail ?? []).map((f) => f.if)].map((v) => String(v ?? '')).join(' ')));

export type { K8sSetup };
