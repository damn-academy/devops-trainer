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

import { onBeforeReload } from '../../core/before-reload';
import { clear, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Stage } from '../workshop/types';
import type { CozyFacts, CozyLab, CozyStepFacts, IdentityId } from './lab-types';
import { forgetStartedLabs, LAB_FIELDS_KEY, markLabStarted } from './lab-types';
import type { CozystackTab, Identity } from './platform';
import type { Recorder } from './record';
import { prepareLab, type LaidOut } from './prepare';
import { changes, ESCALATE_EVENT, recordEscalation, TicketQueue, type EscalateDetail } from './tickets';
import { ASSETS, countOf, identityLabel, kubeSource } from './widget';
import { resetButton, RESET_TEXT } from './reset-confirm';
import './stage.css';
import { checkpoints, checkpointKey, indexedDBStore, platformScope, readCheckpoint, type PlatformScope } from './state/checkpoint';
import { session } from './state/session';

const L = {
  discarded: bi('Версия платформы изменилась. Сохранённое состояние удалено.', 'The platform version changed. The saved state was discarded.'), // ru-review
  invalid: bi('Сохранённое состояние повреждено. Платформа запустится заново.', 'The saved state is damaged. The platform will start fresh.'), // ru-review
  saveFailed: bi('Не удалось сохранить платформу.', 'Could not save the platform.'), // ru-review
  // r05 ПРА-11/2: a ticket broken past repair (the customer's database deleted) is started again alone.
  restartTicket: {
    ...RESET_TEXT,
    // The three reset buttons of a ticket lab say what each one resets (persona p33 Аушра, 31.12.2026).
    reset: bi('Начать открытое обращение заново', 'Restart the open ticket'), // ru-review
    question: bi('Подготовить открытое обращение заново и вернуть на платформу то, что ему нужно? Закрытые обращения останутся закрытыми, а команды, набранные до этого, для него не считаются.', 'Prepare the open ticket again and put back on the platform what it needs? The closed tickets stay closed, and the commands typed before no longer count for it.'), // ru-review
    yes: bi('Начать заново', 'Start again'), // ru-review
    working: bi('Обращение готовится заново и придёт, когда платформа будет готова.', 'The ticket is being prepared again and arrives when the platform is ready.'), // ru-review
  },
  // Н-1 (review round 30.12.2026): a ticket whose preparation failed is prepared again by the learner, not in an endless loop.
  retryTicket: {
    ...RESET_TEXT,
    reset: bi('Повторить подготовку следующего обращения', 'Retry preparing the next ticket'), // ru-review
    question: bi('Подготовить следующее обращение ещё раз? Тренажёр уберёт то, что осталось от неудачной подготовки, и начнёт её сначала.', 'Prepare the next ticket once more? The trainer removes what the failed preparation left and starts it from the beginning.'), // ru-review
    yes: bi('Подготовить заново', 'Prepare again'), // ru-review
    working: bi('Обращение готовится заново и придёт, когда платформа будет готова.', 'The ticket is being prepared again and arrives when the platform is ready.'), // ru-review
  },
  // The cause is not named: it would give away the next ticket's fault (СХЕ-6/4).
  ticketFailed: bi('Следующее обращение подготовить не удалось: платформа не пришла в нужное состояние за отведённое время. Нажмите «Повторить подготовку следующего обращения».', 'The next ticket could not be prepared: the platform did not reach the state it needs in the time allowed. Press “Retry preparing the next ticket”.'), // ru-review
  saved: bi('Платформа сохранена', 'Platform saved'), // ru-review
  checking: bi('Проверяем файлы платформы', 'Checking the platform files'),
  switching: bi('Эта работа идёт на своей платформе, а во вкладке помещается только одна платформа, поэтому страница сохранит текущую и перезагрузится. После перезагрузки откройте работу ещё раз.', 'This work runs on a platform of its own, and a tab holds only one platform, so the page will save the current one and reload. After the reload, open the work again.'),
  starting: bi('Платформа запускается', 'The platform is starting'),
  preparing: bi('Готовим лабораторную', 'Preparing the lab'),
  nextTicket: bi('Готовим следующее обращение…', 'Preparing the next ticket…'),
  missing: bi('Лабораторные этого курса на сайте пока не опубликованы: файлов платформы нет, поэтому запустить её здесь нельзя.', 'The labs of this course are not published on this site yet: the platform files are missing, so the lab cannot run here.'),
  who: bi('Работать как', 'Act as'),
  nodes: bi('Серверы', 'Servers'),
  console: bi('Консоль', 'Console'),
  terminal: bi('Терминал', 'Terminal'),
  sample: bi('Пример вывода с эталонной платформы Cozystack 1.8.0', 'An example of the output of the reference Cozystack 1.8.0 platform'),
  monitoring: bi('Мониторинг', 'Monitoring'), // ru-review
  off: bi('Выключить', 'Power off'),
  on: bi('Включить', 'Power on'),
  offNamed: bi('Выключить сервер', 'Power off server'),
  onNamed: bi('Включить сервер', 'Power on server'),
  offTitle: bi('Выключить сервер: он перестанет отправлять сигналы, как при отключении питания', 'Power the server off: it stops sending heartbeats, as if it lost power'),
  cordoned: bi('закрыт для подов', 'cordoned'),
  // The panel prints both numbers with a fraction («0.25 / 4.0»), after which Russian takes «процессора».
  cpus: bi('процессора', 'CPUs'),
  gib: bi('ГиБ', 'GiB'),
  reached: bi('Цель достигнута', 'Goal reached'),
  greeting: bi('Наберите \x1b[1mhelp\x1b[0m, чтобы увидеть команды этого терминала.', 'Type \x1b[1mhelp\x1b[0m for the commands of this terminal.'),
  nowAs: bi('Теперь команды выполняются от имени', 'Commands now run as'),
  // Persona p32 Нино (31.12.2026): a user switched off in Keycloak stays chosen, and the line says why their commands fail.
  disabledAs: (name: string) => bi(`Пользователь ${name} выключен в Keycloak (enabled: false): Keycloak не даёт ему войти и не продлевает его токен, поэтому kubectl от его имени не получит доступа.`, `The user ${name} is disabled in Keycloak (enabled: false): Keycloak lets him neither log in nor refresh his token, so kubectl gets no access as him.`),
  goneAs: (name: string) => bi(`Пользователь ${name} удалён из Keycloak, и выбрать его больше нельзя.`, `The user ${name} was deleted from Keycloak and can no longer be chosen.`),
  laid: bi('Заготовки этой лабораторной в домашней папке:', 'This lab’s drafts in your home folder:'), // ru-review
  kept: bi('Уже начатые вами в этой лабораторной файлы оставлены как есть:', 'Files you already started in this lab are left as they are:'), // ru-review
  moved: bi('Файл прошлой работы с тем же именем сохранён как', 'The file of an earlier lab with the same name is kept as'), // ru-review
  consoleLoading: bi('Консоль загружается: страница консоли и её первые запросы к API занимают до минуты.', 'The console is loading: its page and its first API requests take up to a minute.'),
};

/** The platform's boot steps (platform.ts marks), as the status line shows them. */
const MARKS: Record<string, ReturnType<typeof bi>> = {
  'saved state restored': bi('сохранённое состояние восстановлено', 'saved state restored'), // ru-review
  'kube.wasm loaded': bi('kube.wasm загружен', 'kube.wasm loaded'),
  'cozy.wasm loaded': bi('cozy.wasm загружен', 'cozy.wasm loaded'),
  'kube-apiserver ready': bi('kube-apiserver готов', 'kube-apiserver ready'),
  'CRDs established': bi('CRD зарегистрированы', 'CRDs established'),
  'platform objects applied': bi('объекты платформы созданы', 'platform objects applied'),
  'cozystack-api ready': bi('cozystack-api готов', 'cozystack-api ready'),
  'apps.cozystack.io available': bi('группа apps.cozystack.io доступна', 'apps.cozystack.io available'),
  'three nodes registered': bi('три узла зарегистрированы', 'three nodes registered'),
  'platform pods placed': bi('поды платформы размещены на узлах', 'platform pods placed on the nodes'),
  'package statuses written': bi('статусы пакетов записаны', 'package statuses written'),
};


interface Platform {
  tab: CozystackTab;
  record: Recorder;
  files: Record<string, string>;
  identity: IdentityId;
  /** The terminal's environment from the lab's setup (prepare.ts). */
  env?: Record<string, string>;
  identities: Identity[];
  /** An identity by id, Keycloak users included (platform.ts findIdentity). */
  findIdentity: (id: string) => Identity | undefined;
  /** The identities offered in a lab (platform.ts identitiesFor). */
  identitiesFor: (labId: string) => Identity[];
  goals: Record<string, [string, number][]>;
  origins: Record<string, string>;
  laidOut?: LaidOut;
  checkpoint: ReturnType<typeof checkpoints>;
  scope: PlatformScope;
  saveError?: string;
}

let platformP: Promise<Platform> | null = null;
let platformScopeNow: PlatformScope | undefined;
let activePlatform: Platform | undefined;

/** Also callable from the lab card when a damaged snapshot prevented boot. */
/** The lab a reset was asked from: after the reload it opens again and boots the clean platform with its progress in sight. */
export const REOPEN_KEY = 'ckl-reopen';

export async function resetPlatform(scope: PlatformScope = 'course', reopen?: string): Promise<void> {
  if (activePlatform && activePlatform.scope === scope) await activePlatform.checkpoint.reset();
  else if (scope !== null) await indexedDBStore(scope).clear();
  // Without it the reload left the learner at the bottom of the lesson with the lab closed,
  // and the clean start looked like a hang (final pass, 18.12.2026).
  try { localStorage.removeItem(LAB_FIELDS_KEY); } catch { /* private mode: nothing was kept */ }
  if (scope !== null) forgetStartedLabs(scope);
  if (reopen) try { sessionStorage.setItem(REOPEN_KEY, reopen); } catch { /* private mode: the card stays closed */ }
  location.reload();
}
const progress: string[] = [];
let listeners: ((s: string) => void)[] = [];

export class AssetsMissing extends Error {}

/**
 * Boots the platform once per page visit; later calls return the same one.
 * A tab holds one kube.wasm, so a lab of another scope (the capstone's own
 * platform, a fresh exam platform) saves the running platform and reloads the
 * page: the first lab started after the reload boots its own.
 */
export function ensurePlatform(status: (s: string) => void = () => {}, scope: PlatformScope = 'course'): Promise<Platform> {
  if (platformP && platformScopeNow !== scope) {
    status(t(L.switching));
    return (async () => {
      const running = await platformP!.catch(() => undefined);
      if (running && running.scope !== null) await running.checkpoint.save().catch(() => {});
      location.reload();
      return new Promise<Platform>(() => {});
    })();
  }
  platformScopeNow = scope;
  listeners.push(status);
  if (progress.length) status(progress.join(' · '));
  if (!platformP) {
    const say = (s: string) => {
      progress.push(s);
      for (const l of listeners) l(`${t(L.starting)}: ${progress.join(' · ')}`);
    };
    platformP = (async () => {
      for (const l of listeners) l(t(L.checking));
      // Where a reload spends its time before bootCozystack's own marks start.
      const t0 = performance.now();
      const took = (what: string) => console.info(`[cozystack-kw] ${what} at ${Math.round(performance.now() - t0)} ms (${Math.round(performance.now())} ms after navigation)`);
      took('platform requested');
      const head = await fetch(`${ASSETS}cozystack-bundle.json`, { method: 'HEAD' }).catch(() => undefined);
      if (!head?.ok || !/json/.test(head.headers.get('content-type') ?? '')) throw new AssetsMissing(t(L.missing));
      const { bootCozystack, IDENTITIES, findIdentity, identitiesFor } = await import('./platform');
      const response = await fetch(`${ASSETS}cozystack-bundle.json`);
      if (!response.ok) throw new Error(`Bundle: HTTP ${response.status}`);
      const bundleText = await response.text();
      const bundle = JSON.parse(bundleText);
      took('bundle fetched and parsed');
      const key = await checkpointKey(bundle.cozystack, bundleText);
      took('checkpoint key hashed');
      const store = indexedDBStore(scope ?? 'exam');
      // An exam platform is always fresh: nothing is restored into it and it is never saved.
      const restore = scope === null ? undefined : await readCheckpoint(store, key, (reason) => say(t(reason === 'version' ? L.discarded : L.invalid))).catch((e) => {
        say(`${t(L.saveFailed)} ${String(e)}`);
        return undefined;
      });
      took(restore ? 'checkpoint read' : 'no checkpoint');
      // No saved platform (none yet, discarded or damaged): no lab of this scope goes on from a saved place.
      if (!restore && scope !== null) forgetStartedLabs(scope);
      const tab = await bootCozystack({
        kube: await kubeSource(),
        cozy: `${ASSETS}cozy.wasm`,
        bundle,
        restore,
        onMark: (m, ms) => say(`${t(MARKS[m] ?? bi(m, m))} ${t(bi(`${(ms / 1000).toFixed(1).replace('.', ',')}\u00a0с`, `${(ms / 1000).toFixed(1)} s`))}`),
        onLog: (l) => console.info(`[cozystack-kw] ${l}`),
      });
      took('platform booted');
      (globalThis as unknown as { __cozystackTab?: unknown }).__cozystackTab = tab;
      // The reload check (scripts/cozystack-state-check.mjs) reaches the lab through this in a production build too.
      void Promise.all([import('./psql'), import('./apps/s3store')]).then(([psql, s3]) => { (globalThis as unknown as { __cozystackLab?: unknown }).__cozystackLab = { ensurePlatform, databaseFor: psql.databaseFor, s3store: s3.s3store }; });
      const saving = checkpoints(tab, key, store);
      const checkpoint: typeof saving = scope === null ? { save: async () => {}, reset: async () => {} } : saving;
      const p: Platform = {
        tab, record: session.record, identities: IDENTITIES, findIdentity, identitiesFor, checkpoint, scope,
        get files() { return session.files; }, set files(v) { session.files = v; },
        get identity() { return session.identity; }, set identity(v) { session.identity = v; },
        get goals() { return session.goals; },
        get origins() { return session.origins; }, set origins(v) { session.origins = v; },
      };
      const save = () => { void checkpoint.save().then(() => { p.saveError = undefined; }, (e) => { p.saveError = `${t(L.saveFailed)} ${String(e)}`; }); };
      // pagehide is best effort: browsers may kill a page before async work finishes.
      // The periodic and visibility checkpoints keep the last committed snapshot.
      window.addEventListener('pagehide', save);
      document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
      setInterval(save, 60_000);
      // An update of the offline course reloads the page between lessons: it waits for this save.
      if (scope !== null) onBeforeReload(() => checkpoint.save());
      activePlatform = p;
      return p;
    })();
    platformP.catch(() => { platformP = null; platformScopeNow = undefined; progress.length = 0; });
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
  /** Called after every command line the learner runs in the terminal, with its exit code. */
  onCommand?: (line: string, exit: number) => void;
}

type PaneT = import('../cloudlab/panes').Pane;

export function cozyStage(o: CozyStageOptions): Stage<CozyStepFacts> {
  let p: Platform | null = null;
  let pane: PaneT | null = null;
  /** The tab of the panel the lab opens on. */
  let firstTab: HTMLElement | undefined;
  let consoleView: { reload(): void; dispose(): void } | null = null;
  let contextLabel: HTMLElement | null = null;
  let shell: import('./shell').CozyShell | null = null;
  let Pane: typeof import('../cloudlab/panes').Pane | null = null;
  let collect: typeof import('./facts').collectFacts | null = null;
  const stops: (() => void)[] = [];
  const goalIds = o.lab.parts.flatMap((x) => x.goals.map((g) => g.id));
  let completed = false;
  let last: CozyFacts | null = null;
  /** The ticket queue of a lab with tickets (tickets.ts); none in exam mode, where the exam lab prepares its tickets itself. */
  let queue: TicketQueue | null = null;
  /** Goals of a ticket started again, taken off the reached goals at the next round (TicketQueue.restart). */
  const pendingUndone = new Set<string>();
  let restartTicketBox: HTMLElement | null = null;
  let retryTicketBox: HTMLElement | null = null;
  const nodesBar = h('div.ckl-nodes', { role: 'group' });
  const saveStatus = h('span.small', { role: 'status' });
  const toast = h('p.ckl-toast', { role: 'status', 'aria-live': 'polite' });
  let showPanel: (which: 'console' | 'terminal' | 'monitoring') => void = () => {};

  const identity = (): Identity => p!.findIdentity(p!.identity) ?? p!.identities[0];

  const renderNodes = (f: CozyFacts) => {
    clear(nodesBar);
    nodesBar.setAttribute('aria-label', t(L.nodes));
    for (const n of [...f.nodes].sort((a, b) => a.name.localeCompare(b.name))) {
      const state = n.off ? 'off' : n.ready ? 'ready' : 'notready';
      const power = o.lab.power ?? !o.lab.id.startsWith('c2.');
      const btn = !power ? '' : h('button.btn.small.ghost.ckl-power', { type: 'button', title: n.off ? t(L.on) : t(L.offTitle), 'aria-label': `${t(n.off ? L.onNamed : L.offNamed)} ${n.name}` }, t(n.off ? L.on : L.off)) as HTMLButtonElement;
      if (btn) btn.addEventListener('click', () => {
        btn.disabled = true;
        const name = n.name;
        void (n.off ? p!.tab.nodes.recover(name) : Promise.resolve(p!.tab.nodes.fail(name))).then(refresh);
      });
      const bar = (used: number, total: number) => h('span.ckl-meter', { 'aria-hidden': 'true' }, h('span', { style: `width:${Math.min(100, total ? (100 * used) / total : 0).toFixed(1)}%` }));
      nodesBar.append(h('div.ckl-node', { 'data-state': state, 'data-cordoned': n.unschedulable ? '1' : undefined },
        h('div.ckl-node-head', {}, h('b', {}, n.name), h('span.ckl-node-state', {}, n.off ? (n.ready ? 'off · Ready' : 'off · NotReady') : n.ready ? 'Ready' : 'NotReady'), n.unschedulable ? h('span.ckl-badge', {}, 'SchedulingDisabled') : '', btn),
        h('div.ckl-node-row', { title: `CPU: ${n.cpuRequested}m / ${n.cpu}m` }, h('span', {}, 'CPU'), bar(n.cpuRequested, n.cpu), h('span', {}, `${(n.cpuRequested / 1000).toFixed(2)} / ${(n.cpu / 1000).toFixed(1)} ${t(L.cpus)}`)),
        h('div.ckl-node-row', { title: `memory: ${n.memoryRequestedMi}Mi / ${n.memoryMi}Mi` }, h('span', {}, 'RAM'), bar(n.memoryRequestedMi, n.memoryMi), h('span', {}, `${(n.memoryRequestedMi / 1024).toFixed(1)} / ${(n.memoryMi / 1024).toFixed(0)} ${t(L.gib)}`)),
        h('div.ckl-node-row.small', {}, `${countOf(n.pods, ['под', 'пода', 'подов'], ['pod', 'pods'])} · ${countOf(n.volumes, ['том', 'тома', 'томов'], ['volume', 'volumes'])} LINSTOR`)));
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
      saveStatus.textContent = p.saveError ?? '';
    } catch (e) {
      console.warn(`[cozystack-kw] facts: ${String(e)}`);
    } finally {
      refreshing = false;
    }
  };

  return {
    async boot(status) {
      p = await ensurePlatform(status, platformScope(o.lab, !!o.exam));
      status(t(L.preparing));
      const [shellMod, panes, factsMod, { splitArgs }] = await Promise.all([import('./shell'), import('../cloudlab/panes'), import('./facts'), import('../kube-wasm/loader')]);
      const prepared = performance.now();
      // A lab with a ticket queue does not name what it prepares: the line named the place of the next fault, though
      // the lab promises no hints (review round 29.12.2026, СХЕ-6/4).
      const quiet = !!o.lab.tickets?.length;
      await prepareLab(p, o.lab, (x) => status(quiet ? t(L.preparing) : `${t(L.preparing)}: ${x}`));
      session.opened[o.lab.id] ??= p.record.clock();
      if (p.scope !== null) markLabStarted(o.lab.id, p.scope);
      if (o.lab.tickets?.length && !o.exam) {
        const pl = p;
        queue = new TicketQueue(pl, o.lab, () => pl.record.clock(), () => { toast.textContent = t(L.nextTicket); }, () => saveSoon(false));
        // The escalation form of a ticket (c2/labs/tickets/escalate.ts) sends its note as an event.
        const onEscalate = (e: Event) => {
          const d = (e as CustomEvent<EscalateDetail>).detail;
          if (d?.lab !== o.lab.id) return;
          recordEscalation(o.lab.id, d.part, d.note, identity().user, pl.record.clock());
          saveSoon(false);
        };
        globalThis.addEventListener?.(ESCALATE_EVENT, onEscalate);
        stops.push(() => globalThis.removeEventListener?.(ESCALATE_EVENT, onEscalate));
      }
      console.info(`[cozystack-kw] lab ${o.lab.id} prepared in ${Math.round(performance.now() - prepared)} ms (${Math.round(performance.now())} ms after navigation)`);
      Pane = panes.Pane;
      collect = factsMod.collectFacts;
      shell = new shellMod.CozyShell(p.tab, identity, splitArgs, { files: () => p!.files, env: () => p!.env ?? {}, record: p.record, trustDatabaseOwner: o.lab.id.startsWith('c0.'), onContext: (name) => { if (contextLabel) contextLabel.textContent = name; }, onCommand: (line, exit) => { if (exit === 0 && changes(line)) saveSoon(); o.onCommand?.(line, exit); } });
    },

    mount() {
      const consoleBox = h('div.ckl-panel.ckl-console', { 'data-panel': 'console' });
      const termBox = h('div.ckl-panel.ckl-term', { 'data-panel': 'terminal' });
      const monitoringBox = h('div.ckl-panel.ckl-monitoring', { 'data-panel': 'monitoring' });
      void import('./obs/panel').then(({ mountMonitoring }) => stops.push(mountMonitoring(monitoringBox, p!.tab, identity)));
      const who = h('select', { id: `ckl-who-${o.lab.id}` }) as HTMLSelectElement;
      // The list follows the realm: a user put into Keycloak appears at once, a deleted one goes.
      // The chosen user's state as last shown, so that a switch-off or a deletion is said once in the terminal.
      let shownDisabled = !!p!.findIdentity(p!.identity)?.disabled;
      const fillWho = () => {
        clear(who);
        const offered = p!.identitiesFor(o.lab.id);
        if (!offered.some((i) => i.id === p!.identity)) {
          const cur = p!.findIdentity(p!.identity);
          if (cur) offered.push(cur);
          else if (p!.identity.startsWith('kc:') && offered.length) {
            // A deleted Keycloak user: the list and the terminal move together to the lab's first identity,
            // so the list never shows one user while the commands run as another.
            pane?.notice(`\x1b[2m${t(L.goneAs(p!.identity.slice(3)))}\x1b[0m`);
            p!.identity = offered[0].id as IdentityId;
            window.dispatchEvent(new Event('cozystack-identity'));
            consoleView?.reload();
            pane?.notice(`\x1b[2m${t(L.nowAs)} ${identity().user}\x1b[0m`);
          }
        }
        for (const i of offered) who.append(h('option', { value: i.id }, identityLabel(i)));
        who.value = p!.identity;
        const cur = p!.findIdentity(p!.identity);
        if (!!cur?.disabled !== shownDisabled) {
          shownDisabled = !!cur?.disabled;
          if (cur?.disabled) pane?.notice(`\x1b[2m${t(L.disabledAs(cur.name ?? cur.user))}\x1b[0m`);
        }
      };
      fillWho();
      // A list with the focus is not rebuilt under the learner's hand (an open list would close);
      // it catches up as soon as it loses the focus, so no stale label keeps a user's old groups.
      let pendingFill = false;
      const onIdentities = () => { if (document.activeElement !== who) fillWho(); else pendingFill = true; };
      who.addEventListener('blur', () => { if (pendingFill) { pendingFill = false; fillWho(); } });
      window.addEventListener('cozystack-identities', onIdentities);
      stops.push(() => window.removeEventListener('cozystack-identities', onIdentities));
      contextLabel = h('span.ckl-context', { 'aria-label': t(bi('Контекст Kubernetes', 'Kubernetes context')) }, shell?.contexts.current ?? 'management'); // ru-review
      const tabs = h('div.ckl-tabs', { role: 'tablist' });
      const first = o.lab.panel ?? 'console';
      const work = h('div.ckl-work', { 'data-show': first }, consoleBox, termBox, monitoringBox);
      const wait = h('p.ckl-wait', { role: 'status' }, t(L.consoleLoading));
      consoleBox.append(wait);
      showPanel = (which) => {
        work.setAttribute('data-show', which);
        for (const b of tabs.querySelectorAll('button')) b.setAttribute('aria-selected', String(b.getAttribute('data-panel') === which));
        if (which === 'terminal') {
          pane?.refit();
          pane?.focus();
        }
      };
      for (const which of ['console', 'terminal', 'monitoring'] as const) {
        const b = h('button.ckl-tab', { type: 'button', role: 'tab', 'data-panel': which, 'aria-selected': String(which === first) }, t(which === 'console' ? L.console : which === 'monitoring' ? L.monitoring : L.terminal));
        b.addEventListener('click', () => showPanel(which));
        if (which === first) firstTab = b;
        tabs.append(b);
      }
      void import('./console').then(({ mountConsole, CONSOLE_PATH }) => {
        const view = mountConsole(consoleBox, p!.tab, identity, CONSOLE_PATH, p!.record);
        consoleView = view;
        // Without a console build the frame is not shown, and its notice replaces the placeholder.
        void view.missing.then((none) => { if (none) wait.remove(); });
        // The placeholder goes once the console has drawn its first page.
        const ready = () => {
          const doc = consoleBox.querySelector('iframe')?.contentDocument;
          if (!doc || (doc.body?.textContent ?? '').trim().length < 20) return false;
          wait.remove();
          return true;
        };
        const poll = window.setInterval(() => { if (ready()) clearInterval(poll); }, 500);
        stops.push(() => clearInterval(poll));
      });
      who.addEventListener('change', () => {
        p!.identity = who.value as IdentityId;
        window.dispatchEvent(new Event('cozystack-identity'));
        consoleView?.reload();
        pane?.notice(`\x1b[2m${t(L.nowAs)} ${identity().user}\x1b[0m`);
        const chosen = identity();
        shownDisabled = !!chosen.disabled;
        if (chosen.disabled) pane?.notice(`\x1b[2m${t(L.disabledAs(chosen.name ?? chosen.user))}\x1b[0m`);
        // The list keeps the keyboard otherwise, and letters typed next pick
        // other identities instead of reaching the terminal (personas C1, 17.12.2026).
        // A name typed into the closed list changes it at its first letter, so the
        // terminal takes the keyboard only once the typing stops, or at Enter: the
        // rest of the name went into the command line (personas C1 round 2, 18.12.2026).
        handOver(900);
      });
      let handTimer = 0;
      const handOver = (ms: number) => {
        clearTimeout(handTimer);
        handTimer = window.setTimeout(() => {
          if (document.activeElement !== who) return;
          if (termBox.offsetParent !== null) pane?.focus();
          else who.blur();
        }, ms);
      };
      who.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); handOver(0); }
        else if (e.key.length === 1) handOver(900);
      });
      stops.push(() => clearTimeout(handTimer));
      const reset = resetButton(() => resetPlatform(p!.scope, o.lab.id), t(L.saveFailed));
      let restartBox: HTMLElement | null = null;
      if (queue) {
        const q = queue;
        restartBox = resetButton(async () => {
          for (const id of q.restart()) pendingUndone.add(id);
          saveSoon(false);
        }, t(L.saveFailed), true, L.restartTicket);
        restartBox.hidden = !q.openPart();
        restartTicketBox = restartBox;
        retryTicketBox = resetButton(async () => { q.restart(); toast.textContent = t(L.nextTicket); saveSoon(false); }, t(L.saveFailed), true, L.retryTicket);
        retryTicketBox.hidden = !!q.openPart() || !q.failedPart();
      }
      const sh = shell!;
      pane = new Pane!({ title: t(L.terminal), shell: sh, prompt: () => sh.prompt(), fontSize: window.innerWidth >= 1700 ? 15 : 13 });
      termBox.append(pane.el);
      const files = filesNote(p!.laidOut);
      // ПРА-10/1: the lab's text may refer to the reference platform's output; it is in the window on any screen.
      const sample = o.lab.sample && !o.exam
        ? h('details.ckl-sample-box', {}, h('summary.small', {}, t(L.sample)), h('pre.ckl-sample', {}, h('code', {}, `$ ${o.lab.sample.command}\n${o.lab.sample.output}`)))
        : null;
      return h('div.ckl-stage', { 'data-exam': o.exam ? '1' : undefined },
        h('div.ckl-bar', {}, h('label.ckl-who', { for: who.id }, h('span', {}, t(L.who)), who), contextLabel, tabs, reset, ...(restartBox ? [restartBox] : []), ...(retryTicketBox ? [retryTicketBox] : []), saveStatus, toast),
        ...(files ? [files.el] : []),
        ...(sample ? [sample] : []),
        nodesBar,
        work);
    },

    async attached() {
      const onResize = () => pane?.refit();
      window.addEventListener('resize', onResize);
      stops.push(() => window.removeEventListener('resize', onResize));
      requestAnimationFrame(onResize);
      pane?.notice(t(L.greeting));
      const files = filesNote(p?.laidOut);
      if (files) pane?.notice(`\x1b[2m${files.text}\x1b[0m`);
      if (o.lab.panel === 'terminal') {
        pane?.refit();
        pane?.focus();
      } else if (document.activeElement?.closest('.ckl-top')) {
        // The window opened with the focus on its «back» button: typing a command and Enter there
        // closed the lab (persona round 24.12.2026). The focus moves to the tab of the open panel.
        firstTab?.focus();
      }
      await refresh();
      const timer = setInterval(() => void refresh(), 3000);
      stops.push(() => clearInterval(timer));
    },

    async facts(done) {
      if (pendingUndone.size) {
        for (const id of pendingUndone) done.delete(id);
        session.goals[o.lab.id] = (session.goals[o.lab.id] ?? []).filter(([id]) => !pendingUndone.has(id));
        pendingUndone.clear();
      }
      for (const [id, at] of session.goals[o.lab.id] ?? []) if (!done.has(id)) done.set(id, at);
      // A goal reached by a command that changes nothing (curl, a SELECT) is saved too.
      if (done.size > (session.goals[o.lab.id]?.length ?? 0)) saveSoon(false);
      session.goals[o.lab.id] = [...done];
      if (!completed && goalIds.length && goalIds.every((id) => done.has(id))) {
        completed = true;
        o.onComplete?.();
        void p!.checkpoint.save().then(() => { toast.textContent = t(L.saved); }, (e) => {
          toast.textContent = `${t(L.saveFailed)} ${String(e)}`;
        });
      }
      const c = last && Date.now() - lastAt < 1500 ? last : await facts();
      lastAt = Date.now();
      const since = session.opened[o.lab.id] ?? 0;
      // Commands typed before this lab was first prepared belong to other labs: a quota listed in the
      // previous lab marked this lab's goal before the learner typed anything (persona round 24.12.2026).
      const own = since ? { ...c, typed: c.typed.filter((x) => x.at >= since) } : c;
      if (queue) {
        queue.tick(done);
        own.tickets = queue.fact(own.typed);
        if (restartTicketBox) restartTicketBox.hidden = !queue.openPart();
        // A failed preparation of the next ticket is told once no ticket is open: the learner works on the open one first.
        const failed = !queue.openPart() && !!queue.failedPart();
        if (retryTicketBox) retryTicketBox.hidden = !failed;
        if (failed) toast.textContent = t(L.ticketFailed);
      }
      return { c: own, done, now: p!.record.clock(), since };
    },

    arrived(index) {
      return queue ? queue.arrived(index) : true;
    },

    clock: () => p?.record.clock() ?? 0,

    // Back to the terminal after the parts panel took the focus, when the terminal is on screen.
    focus() {
      if (pane && pane.el.offsetParent !== null) pane.focus();
    },

    // Every program of the terminal (shell.ts and the ext.ts commands) and the SQL a psql prompt takes.
    isCommand: (code) => /^(kubectl|k|psql|virtctl|node|curl|load|watch|cat|ls|help|nano|vi|vim|cp|echo|export|sed|writer|mysql|clickhouse-client|redis-cli|rabbitmqadmin|amqp-[a-z-]+|kafka-[a-z-]+\.sh|aws|git|flux|date)(?=\s|$)|^(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|GRANT|SET|\\dt|\\du|\\l|\\q)\b/i.test(code) || /^[A-Z][A-Z0-9_]*=\S*\s/.test(code),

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
      pane?.notice(`\x1b[32m✓ ${goal}\x1b[0m`);
    },

    dispose() {
      // Leaving the lab for a lesson or another lab: the platform stays in the tab, and the save
      // keeps what changed if the learner reloads or closes the page soon after.
      if (p && p.scope !== null) void p.checkpoint.save().catch(() => {});
      for (const s of stops.splice(0)) s();
      pane?.dispose();
      pane = null;
      consoleView?.dispose();
      consoleView = null;
    },
  };
}

let lastAt = 0;

/** A command line that changes the platform or the home files (tickets.ts). */
export { changes };

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let settleTimer: ReturnType<typeof setTimeout> | undefined;
/** How soon a change is saved, and when it is saved again after the platform has acted on it. */
export const SAVE_AFTER_MS = 2_000;
export const SAVE_SETTLED_MS = 20_000;
/**
 * Saves the platform 2 s after the last command that changed something or
 * the last goal reached, and, after a command, once more 20 s later: a
 * deletion or a rollout goes on for a while after the command returns, and
 * the first save catches it midway. The save after the last goal comes before
 * the cleanup a step asks for at the end, and the minute's save was lost when
 * the learner reloaded or left soon after (personas C1, 17.12.2026: two
 * databases deleted at the end of c1.restore-orders were back in the next
 * lab; round 2, 18.12.2026: a 10 s delay still lost the deletions and goals
 * of the last moments, because a reload gives the async save no time).
 */
function saveSoon(settle = true): void {
  const save = () => { void activePlatform?.checkpoint.save().catch(() => {}); };
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, SAVE_AFTER_MS);
  if (!settle) return;
  clearTimeout(settleTimer);
  settleTimer = setTimeout(save, SAVE_SETTLED_MS);
}

/**
 * Which drafts the lab put in the home folder, for the line above the
 * servers and the terminal: a lab that continues the learner's platform
 * finds earlier labs' files there too, and the learner should not have to
 * guess which file is this lab's.
 */
export function filesNote(r: LaidOut | undefined): { el: HTMLElement; text: string } | undefined {
  if (!r || (!r.laid.length && !r.kept.length && !r.notes?.length)) return undefined;
  const el = h('p.ckl-files', { role: 'status' });
  const parts: string[] = [];
  const list = (label: string, names: string[]) => {
    el.append(`${el.childNodes.length ? ' ' : ''}${label} `);
    names.forEach((n, i) => el.append(...(i ? [', '] : []), h('code', {}, n)));
    el.append('.');
    parts.push(`${label} ${names.join(', ')}.`);
  };
  if (r.laid.length) list(t(L.laid), r.laid);
  if (r.kept.length) list(t(L.kept), r.kept);
  for (const [, copy] of r.moved) list(t(L.moved), [copy]);
  for (const n of r.notes ?? []) {
    el.append(`${el.childNodes.length ? ' ' : ''}${n}`);
    parts.push(n);
  }
  return { el, text: parts.join(' ') };
}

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
