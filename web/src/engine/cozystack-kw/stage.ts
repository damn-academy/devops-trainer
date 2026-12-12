// The Cozystack stage of the course labs: the right-hand side of the
// workshop shell (engine/workshop) for a lab of lab-types.ts. It shows the
// three servers with their capacity, the identity selector, the real
// Cozystack console in a frame and a terminal pane (engine/cloudlab panes.ts)
// with the Cozystack shell, side by side on a wide screen and as tabs on a
// narrow one. Goal facts come from facts.ts.
//
// The platform boots once per page visit and stays in a module-level
// singleton while the learner moves between lessons: a lab's dispose stops
// its views and timers, never the platform. Before a lab starts, its
// `prepare` manifests are created as the platform administrator when their
// objects are missing, its files go to the home directory, and the identity
// switches to the lab's.

import { clear, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Stage } from '../workshop/types';
import type { CozyFacts, CozyLab, CozyStepFacts, IdentityId } from './lab-types';
import type { CozystackTab, Identity } from './platform';
import type { Recorder } from './record';
import { prepareLab } from './prepare';
import { ASSETS, IDENTITY_LABELS, kubeSource } from './widget';
import './stage.css';

const L = {
  checking: bi('Проверяем файлы платформы', 'Checking the platform files'),
  starting: bi('Платформа запускается', 'The platform is starting'),
  preparing: bi('Готовим лабораторную', 'Preparing the lab'),
  missing: bi('Лабораторные этого курса на сайте пока не опубликованы: файлов платформы нет, поэтому запустить её здесь нельзя.', 'The labs of this course are not published on this site yet: the platform files are missing, so the lab cannot run here.'),
  who: bi('Работать как', 'Act as'),
  nodes: bi('Серверы', 'Servers'),
  console: bi('Консоль', 'Console'),
  terminal: bi('Терминал', 'Terminal'),
  off: bi('Выключить', 'Power off'),
  on: bi('Включить', 'Power on'),
  offTitle: bi('Выключить сервер: он перестанет отправлять сигналы, как при отключении питания', 'Power the server off: it stops sending heartbeats, as if it lost power'),
  cordoned: bi('закрыт для подов', 'cordoned'),
  pods: bi('подов', 'pods'),
  volumes: bi('томов', 'volumes'),
  cores: bi('ядер', 'cores'),
  gib: bi('ГиБ', 'GiB'),
  reached: bi('Цель достигнута', 'Goal reached'),
};

interface Platform {
  tab: CozystackTab;
  record: Recorder;
  files: Record<string, string>;
  identity: IdentityId;
  identities: Identity[];
}

let platformP: Promise<Platform> | null = null;
const progress: string[] = [];
let listeners: ((s: string) => void)[] = [];

export class AssetsMissing extends Error {}

/** Boots the platform once per page visit; later calls return the same one. */
export function ensurePlatform(status: (s: string) => void = () => {}): Promise<Platform> {
  listeners.push(status);
  if (progress.length) status(progress.join(' · '));
  if (!platformP) {
    const say = (s: string) => {
      progress.push(s);
      for (const l of listeners) l(`${t(L.starting)}: ${progress.join(' · ')}`);
    };
    platformP = (async () => {
      for (const l of listeners) l(t(L.checking));
      const head = await fetch(`${ASSETS}cozystack-bundle.json`, { method: 'HEAD' }).catch(() => undefined);
      if (!head?.ok || !/json/.test(head.headers.get('content-type') ?? '')) throw new AssetsMissing(t(L.missing));
      const [{ bootCozystack, IDENTITIES }, { newRecorder }] = await Promise.all([import('./platform'), import('./record')]);
      const tab = await bootCozystack({
        kube: await kubeSource(),
        cozy: `${ASSETS}cozy.wasm`,
        bundle: `${ASSETS}cozystack-bundle.json`,
        onMark: (m, ms) => say(`${m} ${(ms / 1000).toFixed(1)} s`),
        onLog: (l) => console.info(`[cozystack-kw] ${l}`),
      });
      (globalThis as unknown as { __cozystackTab?: unknown }).__cozystackTab = tab;
      return { tab, record: newRecorder(), files: {}, identity: 'platform-admin' as IdentityId, identities: IDENTITIES };
    })();
    platformP.catch(() => { platformP = null; progress.length = 0; });
  }
  return platformP.finally(() => { listeners = listeners.filter((l) => l !== status); });
}

export interface CozyStageOptions {
  lab: CozyLab;
  /** Exam mode: no steps around the stage. */
  exam?: boolean;
  /** Every goal of the lab is reached (called once). */
  onComplete?: () => void;
  /** Called with fresh facts every few seconds. */
  onFacts?: (f: CozyFacts) => void;
}

type PaneT = import('../cloudlab/panes').Pane;

export function cozyStage(o: CozyStageOptions): Stage<CozyStepFacts> {
  let p: Platform | null = null;
  let pane: PaneT | null = null;
  let consoleView: { reload(): void; dispose(): void } | null = null;
  let shell: import('./shell').CozyShell | null = null;
  let Pane: typeof import('../cloudlab/panes').Pane | null = null;
  let collect: typeof import('./facts').collectFacts | null = null;
  const stops: (() => void)[] = [];
  const goalIds = o.lab.parts.flatMap((x) => x.goals.map((g) => g.id));
  let completed = false;
  let last: CozyFacts | null = null;
  const nodesBar = h('div.ckl-nodes', { role: 'group' });
  const toast = h('p.ckl-toast', { role: 'status', 'aria-live': 'polite' });
  let showPanel: (which: 'console' | 'terminal') => void = () => {};

  const identity = (): Identity => p!.identities.find((i) => i.id === p!.identity) ?? p!.identities[0];

  const renderNodes = (f: CozyFacts) => {
    clear(nodesBar);
    nodesBar.setAttribute('aria-label', t(L.nodes));
    for (const n of [...f.nodes].sort((a, b) => a.name.localeCompare(b.name))) {
      const state = n.off ? 'off' : n.ready ? 'ready' : 'notready';
      const btn = h('button.btn.small.ghost.ckl-power', { type: 'button', title: n.off ? t(L.on) : t(L.offTitle) }, t(n.off ? L.on : L.off)) as HTMLButtonElement;
      btn.addEventListener('click', () => {
        btn.disabled = true;
        const name = n.name;
        void (n.off ? p!.tab.nodes.recover(name) : Promise.resolve(p!.tab.nodes.fail(name))).then(refresh);
      });
      const bar = (used: number, total: number) => h('span.ckl-meter', { 'aria-hidden': 'true' }, h('span', { style: `width:${Math.min(100, total ? (100 * used) / total : 0).toFixed(1)}%` }));
      nodesBar.append(h('div.ckl-node', { 'data-state': state, 'data-cordoned': n.unschedulable ? '1' : undefined },
        h('div.ckl-node-head', {}, h('b', {}, n.name), h('span.ckl-node-state', {}, n.off ? (n.ready ? 'off · Ready' : 'off · NotReady') : n.ready ? 'Ready' : 'NotReady'), n.unschedulable ? h('span.ckl-badge', {}, 'SchedulingDisabled') : '', btn),
        h('div.ckl-node-row', { title: `CPU: ${n.cpuRequested}m / ${n.cpu}m` }, h('span', {}, 'CPU'), bar(n.cpuRequested, n.cpu), h('span', {}, `${(n.cpuRequested / 1000).toFixed(2)} / ${(n.cpu / 1000).toFixed(1)} ${t(L.cores)}`)),
        h('div.ckl-node-row', { title: `memory: ${n.memoryRequestedMi}Mi / ${n.memoryMi}Mi` }, h('span', {}, 'RAM'), bar(n.memoryRequestedMi, n.memoryMi), h('span', {}, `${(n.memoryRequestedMi / 1024).toFixed(1)} / ${(n.memoryMi / 1024).toFixed(0)} ${t(L.gib)}`)),
        h('div.ckl-node-row.small', {}, `${n.pods} ${t(L.pods)} · ${n.volumes} ${t(L.volumes)} LINSTOR`)));
    }
  };

  const facts = async (): Promise<CozyFacts> => {
    const f = await collect!(p!.tab, p!.record);
    last = f;
    o.onFacts?.(f);
    return f;
  };
  let refreshing = false;
  const refresh = async () => {
    if (refreshing || !p) return;
    refreshing = true;
    try {
      renderNodes(await facts());
    } catch (e) {
      console.warn(`[cozystack-kw] facts: ${String(e)}`);
    } finally {
      refreshing = false;
    }
  };

  return {
    async boot(status) {
      p = await ensurePlatform(status);
      status(t(L.preparing));
      const [shellMod, panes, factsMod, { splitArgs }] = await Promise.all([import('./shell'), import('../cloudlab/panes'), import('./facts'), import('../kube-wasm/loader')]);
      await prepareLab(p, o.lab, (x) => status(`${t(L.preparing)}: ${x}`));
      Pane = panes.Pane;
      collect = factsMod.collectFacts;
      shell = new shellMod.CozyShell(p.tab, identity, splitArgs, { files: () => p!.files, record: p.record });
    },

    mount() {
      const consoleBox = h('div.ckl-panel.ckl-console', { 'data-panel': 'console' });
      const termBox = h('div.ckl-panel.ckl-term', { 'data-panel': 'terminal' });
      const who = h('select', { id: `ckl-who-${o.lab.id}` }) as HTMLSelectElement;
      for (const i of p!.identities) who.append(h('option', { value: i.id }, `${i.user} — ${t(IDENTITY_LABELS[i.id] ?? bi(i.id, i.id))}`));
      who.value = p!.identity;
      const tabs = h('div.ckl-tabs', { role: 'tablist' });
      const work = h('div.ckl-work', { 'data-show': 'console' }, consoleBox, termBox);
      showPanel = (which) => {
        work.setAttribute('data-show', which);
        for (const b of tabs.querySelectorAll('button')) b.setAttribute('aria-selected', String(b.getAttribute('data-panel') === which));
        if (which === 'terminal') {
          pane?.refit();
          pane?.focus();
        }
      };
      for (const which of ['console', 'terminal'] as const) {
        const b = h('button.ckl-tab', { type: 'button', role: 'tab', 'data-panel': which, 'aria-selected': String(which === 'console') }, t(which === 'console' ? L.console : L.terminal));
        b.addEventListener('click', () => showPanel(which));
        tabs.append(b);
      }
      void import('./console').then(({ mountConsole, CONSOLE_PATH }) => {
        consoleView = mountConsole(consoleBox, p!.tab, identity, CONSOLE_PATH, p!.record);
      });
      who.addEventListener('change', () => {
        p!.identity = who.value as IdentityId;
        consoleView?.reload();
        pane?.write(`\r\n\x1b[2m(${identity().user})\x1b[0m\r\n`);
      });
      const sh = shell!;
      pane = new Pane!({ title: t(L.terminal), shell: sh, prompt: () => sh.prompt(), fontSize: window.innerWidth >= 1700 ? 15 : 13 });
      termBox.append(pane.el);
      return h('div.ckl-stage', { 'data-exam': o.exam ? '1' : undefined },
        h('div.ckl-bar', {}, h('label.ckl-who', { for: who.id }, h('span', {}, t(L.who)), who), tabs, toast),
        nodesBar,
        work);
    },

    async attached() {
      const onResize = () => pane?.refit();
      window.addEventListener('resize', onResize);
      stops.push(() => window.removeEventListener('resize', onResize));
      requestAnimationFrame(onResize);
      pane?.write('Type \x1b[1mhelp\x1b[0m for the commands of this terminal.\r\n');
      await refresh();
      const timer = setInterval(() => void refresh(), 3000);
      stops.push(() => clearInterval(timer));
    },

    async facts(done) {
      if (!completed && goalIds.length && goalIds.every((id) => done.has(id))) {
        completed = true;
        o.onComplete?.();
      }
      const c = last && Date.now() - lastAt < 1500 ? last : await facts();
      lastAt = Date.now();
      return { c, done, now: p!.record.clock() };
    },

    clock: () => p?.record.clock() ?? 0,

    isCommand: (code) => /^(kubectl|k|psql|virtctl|node|watch|cat|ls|help)\b|^(SELECT|INSERT|CREATE|\\dt|\\q)\b/i.test(code),

    type(cmd, run) {
      if (!pane) return;
      showPanel('terminal');
      if (run === undefined) {
        pane.type(cmd);
        pane.focus();
      } else pane.type(cmd, run);
    },

    announce(goal) {
      toast.textContent = `${t(L.reached)}: ${goal}`;
      pane?.write(`\r\n\x1b[32m✓ ${goal}\x1b[0m\r\n`);
    },

    dispose() {
      for (const s of stops.splice(0)) s();
      pane?.dispose();
      pane = null;
      consoleView?.dispose();
      consoleView = null;
    },
  };
}

let lastAt = 0;

/** Re-exported for the exam page: a `dt.facts/v1` shell around the lab facts. */
export function examFacts(c: CozyFacts): import('../../core/types').Facts {
  return {
    schema: 'dt.facts/v1',
    env: { kind: 'vm', machine: 'cozystack', kernel: 'kube.wasm', at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 }, cwd: '~', hostname: 'cozystack', vars: {}, procs: [], files: {},
    // eslint-disable-next-line no-control-regex
    term: { main: c.typed.slice(-20).map((x) => ({ line: x.line, exit: x.exit, out: x.out.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '') })) },
    cozy: c,
  };
}
