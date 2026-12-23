// The free sandbox of one version: the "how to use" panel with the first
// commands of that era, a start button, then a terminal with the version's
// CLI, a pane with the nodes' and the cluster's events, and the live model
// of the scheduler queue and the nodes (panel.ts). Everything heavy (the
// wasm, xterm) loads only when the learner presses the start button.

import { clear, h } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import type { Mounted } from '../../core/types';
import { versionById } from '../../blocks/time-machine/data/versions';
import { firstCommands, examples, type Example } from './examples';
import { devOverrides, publishedVersions, resolveSource } from './manifest';
import { nodeProfile } from './nodes/profile';
import { eventsPath, normalizeEvent } from './nodes/shapes';
import './time-machine.css';
import { currentQuery } from '../../core/router';

const AUTOSTART = 'dt.tm.autostart';

/** The nodes outlive the page: the control plane keeps running in the tab, so a return to the sandbox reuses them. */
type NodeSimT = Awaited<ReturnType<typeof import('./nodes/kubelet').startNodes>>;
type NodeEventT = import('./nodes/kubelet').NodeEvent;
const session: { nodes?: Promise<NodeSimT>; sink: (e: NodeEventT) => void } = { sink: () => {} };

const L = {
  howtoTag: bi('Как пользоваться песочницей', 'How to use the sandbox'),
  start: (v: string) => bi(`Запустить Kubernetes ${v}`, `Start Kubernetes ${v}`),
  checking: bi('Проверяем, опубликована ли сборка этой версии на сайте…', 'Checking whether this version’s build is published on the site…'),
  missing: (v: string) => bi(
    `Сборка control plane ${v} ещё не опубликована на этом сайте, поэтому запустить её здесь пока нельзя. Ссылки на документацию и список изменений версии на этой странице работают.`,
    `The ${v} control plane build is not published on this site yet, so it cannot start here. The documentation and release notes on this page are available.`),
  reload: bi('В этой вкладке уже работает control plane другой версии. Вкладка перезагрузится и запустит эту версию.', 'This tab already runs another version’s control plane. The tab reloads and starts this version.'),
  loading: (part: string) => ({
    wasm_exec: bi('Загружаем обвязку Go…', 'Loading the Go glue…'),
    download: bi('Скачиваем control plane этой версии (один раз, потом он берётся из кэша браузера)…', 'Downloading this version’s control plane (once; the browser caches it)…'),
    init: bi('Запускаем программу Go…', 'Starting the Go program…'),
  } as Record<string, Bi>)[part] ?? bi('Загружаем…', 'Loading…'),
  starting: bi('Запускаются apiserver, controller-manager и скедулер…', 'Starting the apiserver, controller-manager and scheduler…'),
  nodes: bi('Control plane отвечает. Подключаем три узла…', 'The control plane answers. Connecting three nodes…'),
  account: bi('Узлы подключены. Ждём, пока controller-manager создаст служебную учётную запись default: без неё API-сервер не примет ни одного пода…', 'The nodes are connected. Waiting for the controller-manager to create the default service account: the apiserver admits no pod without it…'),
  ready: (v: string, s: number) => bi(`Kubernetes ${v} работает в этой вкладке, запуск занял ${s} с. Наберите первую команду в терминале.`, `Kubernetes ${v} runs in this tab; it started in ${s} s. Type the first command in the terminal.`),
  failed: bi('Control plane не запустился', 'The control plane did not start'),
  terminal: bi('Терминал', 'Terminal'),
  log: bi('События узлов и кластера', 'Node and cluster events'),
};

function howto(version: string, type: (line: string) => void): HTMLElement {
  const cmds = firstCommands(version);
  const files = examples(version);
  const v = versionById(version);
  const cli = v?.clis ?? ['kubectl'];
  return h('div.howto.tm-howto', { role: 'note' },
    h('p.howto-tag', {}, t(L.howtoTag)),
    h('ol', {},
      h('li', {}, t(bi(`Нажмите кнопку «Запустить Kubernetes ${version}». Через несколько секунд справа появятся три узла, а в терминале — приглашение командной строки.`,
        `Press “Start Kubernetes ${version}”. In a few seconds three nodes appear on the right and the terminal shows a prompt.`))),
      h('li', {}, t(bi(`Наберите команды этой версии или нажмите на любую из них, чтобы она появилась в терминале; Enter запускает команду. В ${version} командная строка — ${cli.join(' и ')}.`,
        `Type the commands of this version, or click one to put it in the terminal; Enter runs it. In ${version} the command-line tool is ${cli.join(' and ')}.`)),
        h('ul.tm-cmds', {}, ...cmds.map((c) => h('li', {},
          h('button.tm-cmd', { type: 'button', onclick: () => type(c.line) }, h('code', {}, c.line)), ' ', t(c.why), '.')))),
      h('li', {}, t(bi(`Смотрите на модель справа: созданный под сначала стоит в очереди скедулера, потом переезжает на узел и зеленеет, когда узел сообщает, что под работает. В каталоге ~ лежат готовые манифесты: ${files.map((f) => f.name).join(', ')}; команда cat покажет любой из них.`,
        `Watch the model on the right: a new pod waits in the scheduler’s queue, moves to a node, and turns green when the node reports it running. The directory ~ holds ready manifests: ${files.map((f) => f.name).join(', ')}; cat shows any of them.`))),
      h('li', {}, t(bi('Команда help в терминале перечисляет всё, что он умеет. Под терминалом идут события: что узлы получили, о чём их спросил apiserver и что записали в API.',
        'The help command lists what the terminal can do. Below it, the events pane shows what the nodes received, what the apiserver asked them and what they wrote to the API.')))));
}

export interface SandboxOptions {
  /** Start without waiting for the button (the e2e test, a reload after switching versions). */
  autostart?: boolean;
  /** Files for ~ in place of the version's example manifests (a task stop's manifests). */
  files?: Example[];
  /** Replaces the "how to use" panel; null leaves it out (the task page explains the commands itself). */
  howto?: HTMLElement | null;
  /** Called once the control plane, the nodes and the terminal are up. */
  onReady?: (s: SandboxSession) => void;
}

/** What a page built around the sandbox gets once it is ready. */
export interface SandboxSession {
  rt: TimeMachineRuntime;
  http: Http;
  apiVersion: string;
  shell: TMShellT;
  /** Puts a line on the prompt; with run, presses Enter too. */
  type(line: string, run?: boolean): void;
  /** Called after every command the learner (or type with run) ran. */
  onCommand(cb: (line: string, code: number) => void): void;
}

export interface SandboxHandle extends Mounted {
  type(line: string, run?: boolean): void;
}

type TMShellT = import('./shell').TMShell;
type Http = import('./nodes/kubelet').Http;
type TimeMachineRuntime = import('./types').TimeMachineRuntime;

export function mountSandbox(root: HTMLElement, version: string, o: SandboxOptions = {}): SandboxHandle {
  clear(root);
  let disposed = false;
  let stopAll = () => {};
  let typeLine: (line: string, run?: boolean) => void = () => {};
  const pendingTyped: [string, boolean][] = [];
  const commandListeners: ((line: string, code: number) => void)[] = [];
  const status = h('p.tm-status', { role: 'status', 'aria-live': 'polite' }, t(L.checking));
  const btn = h('button.btn.primary', { type: 'button', disabled: true }, t(L.start(version))) as HTMLButtonElement;
  const stage = h('div.tm-stage', { hidden: true });
  root.append(h('div.tm-sandbox', { 'data-version': version },
    o.howto === undefined ? howto(version, (line) => queueType(line, false)) : o.howto,
    h('div.tm-startbar', {}, btn, status),
    stage));

  const dev = devOverrides(location.search);
  void publishedVersions({ pageUrl: location.href, manifestUrl: dev.manifest }).then((have) => {
    if (disposed) return;
    if (!have.has(version) && !dev.dev) {
      status.textContent = t(L.missing(version));
      return;
    }
    btn.disabled = false;
    status.textContent = '';
    const auto = o.autostart || sessionStorage.getItem(AUTOSTART) === version || /[?&]autostart=1/.test(currentQuery());
    sessionStorage.removeItem(AUTOSTART);
    if (auto) void start();
  });

  btn.addEventListener('click', () => void start());

  function queueType(line: string, run: boolean) {
    if (started) typeLine(line, run);
    else pendingTyped.push([line, run]);
  }
  let started = false;

  async function start() {
    btn.disabled = true;
    const t0 = performance.now();
    try {
      const { loadRuntime, loadedVersion } = await import('./runtime');
      const loaded = loadedVersion();
      if (loaded && loaded !== version) {
        status.textContent = t(L.reload);
        sessionStorage.setItem(AUTOSTART, version);
        setTimeout(() => location.reload(), 800);
        return;
      }
      const source = await resolveSource(version, { pageUrl: location.href, manifestUrl: dev.manifest, dev: dev.dev });
      if (!source) {
        status.textContent = t(L.missing(version));
        return;
      }
      const [{ startNodes, DEFAULT_NODES, httpOver, dialer }, { TMShell }, { Pane }, { mountPanel, readCluster }] = await Promise.all([
        import('./nodes/kubelet'), import('./shell'), import('../cloudlab/panes'), import('./panel'),
      ]);
      await import('../cloudlab/cloudlab.css');
      const goLog: string[] = [];
      const rt = await loadRuntime(version, {
        source,
        onProgress: (part) => { status.textContent = t(L.loading(part)); },
        onOutput: (fd, text) => { if (fd === 2 && /^[EF]\d{4}|panic|fatal|exited|failed/i.test(text)) goLog.push(text); },
      });
      (globalThis as unknown as { __tm?: unknown }).__tm = rt;
      status.textContent = t(L.starting);
      await rt.start({ controllers: true, scheduler: true, nodes: DEFAULT_NODES.map((n) => n.name) });
      await rt.ready();
      if (disposed) return;
      status.textContent = t(L.nodes);

      stage.hidden = false;
      const profile = nodeProfile(version);
      const panel = mountPanel(version, profile, DEFAULT_NODES);
      const shell = new TMShell(rt, o.files);
      const fontSize = window.innerWidth < 600 ? 12 : 14;
      const term = new Pane({ title: `${t(L.terminal)} · ${rt.info().clis.join(', ')} ${version}`, shell, prompt: () => shell.prompt(), fontSize });
      const log = new Pane({ title: t(L.log), fontSize: fontSize - 1 });
      stage.append(h('div.tm-grid', {}, h('div.tm-panes', {}, term.el, log.el), panel.el));
      term.refit();
      log.refit();
      const logLine = (s: string) => log.write(`${s}\r\n`);
      while (goLog.length) logLine(`\x1b[31m${goLog.shift()}\x1b[0m`);

      session.sink = (e) => {
        logLine(`${e.kind === 'error' ? '\x1b[31m' : e.kind === 'poll' ? '\x1b[2m' : '\x1b[36m'}[${e.node}]\x1b[0m ${t(e.text)}`);
        if (e.kind !== 'poll' && e.kind !== 'error') panel.say(e.text);
      };
      session.nodes ??= startNodes(rt, { onEvent: (e) => session.sink(e) });
      const nodes = await session.nodes;
      const http = httpOver(dialer(rt, rt.info().apiserver));
      const apiVersion = nodes.core.apiVersion;
      // The ServiceAccount admission plugin rejects pods until the controller-manager has created
      // the namespace's default account, a few seconds after start; wait for it, at most 60 s.
      if (apiVersion === 'v1') {
        status.textContent = t(L.account);
        for (const end = performance.now() + 60_000; performance.now() < end && !disposed;) {
          const r = await http('GET', '/api/v1/namespaces/default/serviceaccounts/default').catch(() => ({ status: 0 }));
          if (r.status === 200) break;
          await new Promise((res) => setTimeout(res, 500));
        }
      }
      const seenEvents = new Set<string>();
      let reading = false;
      const tick = async () => {
        if (reading) return;
        reading = true;
        try {
          panel.update(await readCluster(http, apiVersion));
          const ev = await http('GET', eventsPath(apiVersion));
          for (const raw of ev.status === 200 ? ev.body?.items ?? [] : []) {
            const e = normalizeEvent(raw, apiVersion);
            if (seenEvents.has(e.key)) continue;
            seenEvents.add(e.key);
            logLine(`\x1b[33m[event]\x1b[0m ${e.object} ${e.reason}: ${e.message}`);
          }
        } catch (e) {
          console.warn(`[time-machine] ${String(e)}`);
        } finally {
          reading = false;
        }
      };
      await tick();
      const timer = setInterval(() => void tick(), 1000);
      typeLine = (line, run = false) => { term.type(line, run); term.focus(); };
      shell.onCommand = (line, code) => {
        void tick();
        for (const cb of commandListeners) cb(line, code);
      };
      o.onReady?.({ rt, http, apiVersion, shell, type: (line, run) => typeLine(line, run), onCommand: (cb) => commandListeners.push(cb) });
      started = true;
      for (const [l, run] of pendingTyped.splice(0)) term.type(l, run);
      const secs = Math.round((performance.now() - t0) / 100) / 10;
      status.textContent = t(L.ready(version, secs));
      root.querySelector('.tm-sandbox')?.setAttribute('data-ready', '1');
      term.focus();
      const onResize = () => { term.refit(); log.refit(); };
      window.addEventListener('resize', onResize);
      stopAll = () => {
        clearInterval(timer);
        window.removeEventListener('resize', onResize);
        session.sink = () => {};
        term.dispose();
        log.dispose();
        panel.dispose();
      };
      if (disposed) stopAll();
    } catch (e) {
      status.textContent = `${t(L.failed)}: ${String(e)}`;
      btn.disabled = false;
    }
  }

  return {
    dispose() {
      disposed = true;
      stopAll();
    },
    describe: () => status.textContent ?? '',
    type: (line, run = false) => queueType(line, run),
  };
}
