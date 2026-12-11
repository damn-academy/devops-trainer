// The Cloud-90 lab page (#/lab/cloud-90): a landing with Start, then the
// boot of the cluster in this tab, and the workspace: the steps panel on the
// left, terminal panes on the right (main shell, a watch pane, the events
// pane). Heavy parts (kube.wasm, xterm) load only after Start.

import { clear, h } from '../../core/dom';
import type { Mounted, WidgetReg } from '../../core/types';
import { PARTS, type Part, type StepFacts } from './steps';
import './cloudlab.css';

/** The kube.wasm of the published node, as the Cozystack sandbox uses it. */
const NODE_JSON = '/rv64/node/node.json';
const FALLBACK = '/cozystack-kw/';

async function kubeSource(): Promise<{ wasmUrl: string; wasmExecUrl: string; wasmObject?: { base: string; sha256: string; bytes: number; encoding?: 'gzip' | 'zstd' } }> {
  const r = await fetch(NODE_JSON).catch(() => undefined);
  if (r?.ok && /json/.test(r.headers.get('content-type') ?? '')) {
    const b = await r.json() as { objects: string; kubeWasm: { sha256: string; bytes: number }; wasmExec: { sha256: string }; encoding?: 'gzip' | 'zstd' };
    const base = new URL(b.objects, new URL(NODE_JSON, location.href)).href;
    return { wasmUrl: '', wasmExecUrl: `${base}${b.wasmExec.sha256}.js`, wasmObject: { base, sha256: b.kubeWasm.sha256, bytes: b.kubeWasm.bytes, encoding: b.encoding } };
  }
  return { wasmUrl: `${FALLBACK}kube.wasm`, wasmExecUrl: `${FALLBACK}wasm_exec.js` };
}

const FONT_KEY = 'cloud90.font';
/** Narrow columns so the watch pane does not wrap at 1280×800. */
const COLS = '-o custom-columns=NAME:.metadata.name,STATUS:.status.phase,NODE:.spec.nodeName';
const WATCH_ALL = `watch kubectl get pods -A ${COLS.replace('=NAME:', '=NS:.metadata.namespace,NAME:')}`;
const WATCH_APP = `watch kubectl get pods -n duckeats ${COLS}`;
const PART_KEY = 'cloud90.part';

export function mountCloud90(root: HTMLElement): Mounted {
  clear(root);
  let disposed = false;
  let stopAll = () => {};
  const start = h('button.btn.primary.cl-start', { type: 'button' }, 'Start the lab') as HTMLButtonElement;
  const note = h('p.small.muted', {}, 'The first start downloads about 25 MB and needs about 1.5 GB of memory, so close other heavy tabs. After that the lab also works offline. A desktop browser on a laptop works best.');
  const landing = h('div.cl-landing', {},
    h('h1', {}, 'Build and break a cloud in 90 minutes'),
    h('p', {}, 'You get a real Kubernetes cluster in this browser tab, with three nodes, a database operator, GitOps and autoscaling. You will build a small cloud for the DuckEats app, load it, pull the plug on a node, delete everything, and bring it back. Everything happens in the terminal.'),
    start, note);
  root.append(h('div.cl', {}, landing));
  start.addEventListener('click', () => {
    start.disabled = true;
    void boot().catch((e) => {
      landing.append(h('p.err', {}, `The lab did not start: ${String((e as Error)?.message ?? e)}`));
      start.disabled = false;
    });
  });
  if (/[?&]autostart=1/.test(location.hash)) start.click();

  async function boot() {
    const status = h('p.small.cl-status', { role: 'status', 'aria-live': 'polite' }, 'Loading Kubernetes…');
    landing.append(status);
    const [{ bootLab }, { LabShell, typed }, { Pane }, { splitArgs }] = await Promise.all([
      import('./platform'), import('./shell'), import('./panes'), import('../kube-wasm/loader'),
    ]);
    const marks: string[] = [];
    const early: string[] = [];
    const tab = await bootLab({
      kube: await kubeSource(),
      onMark: (m, ms) => {
        marks.push(`${m} ${(ms / 1000).toFixed(1)} s`);
        status.textContent = marks.join(' · ');
      },
      onLog: (l) => early.push(l),
    });
    (globalThis as unknown as { __cloud90?: unknown }).__cloud90 = tab;
    if (disposed) return tab.stop();

    // ── Workspace ──────────────────────────────────────────────────────
    let font = Number(localStorage.getItem(FONT_KEY)) || (window.innerWidth >= 1700 ? 16 : 12);
    const prompt = () => `\x1b[32mstudent@cloud-90\x1b[0m:\x1b[34m${tab.homeFs?.cwd() ?? '~'}\x1b[0m$ `;
    const mainShell = new LabShell(tab, splitArgs);
    const watchShell = new LabShell(tab, splitArgs);
    const main = new Pane({ title: '1 · shell', shell: mainShell, prompt, fontSize: font });
    const watch = new Pane({ title: '2 · watch', shell: watchShell, prompt, autorun: WATCH_ALL, fontSize: font });
    const events = new Pane({ title: '3 · events', fontSize: font });
    const panes = [main, watch, events];
    const nodesBar = h('div.cl-nodes', { 'aria-label': 'Nodes' });
    const mem = h('span.small.muted.cl-mem');
    const smaller = h('button.btn.small.ghost', { type: 'button', title: 'Smaller text', 'aria-label': 'Smaller text' }, 'A−');
    const bigger = h('button.btn.small.ghost', { type: 'button', title: 'Bigger text (projector)', 'aria-label': 'Bigger text' }, 'A+');
    const setFont = (px: number) => {
      font = Math.min(24, Math.max(10, px));
      localStorage.setItem(FONT_KEY, String(font));
      for (const p of panes) p.setFontSize(font);
    };
    smaller.addEventListener('click', () => setFont(font - 1));
    bigger.addEventListener('click', () => setFont(font + 1));

    const steps = h('aside.cl-steps', { 'aria-label': 'Steps' });
    const work = h('div.cl-work', {},
      h('div.cl-bar', {}, nodesBar, h('span.cl-spacer'), mem, smaller, bigger),
      h('div.cl-panes', {}, h('div.cl-main', {}, main.el), h('div.cl-side', {}, watch.el, events.el)));
    clear(root);
    root.append(h('div.cl.cl-ws', {}, steps, work));

    const focusPane = (i: number) => panes[Math.max(0, Math.min(panes.length - 1, i))].focus();
    panes.forEach((p, i) => {
      p.onPrefix = (key) => {
        if (/^[1-3]$/.test(key)) { focusPane(Number(key) - 1); return true; }
        if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'o') { focusPane((i + 1) % panes.length); return true; }
        if (key === 'ArrowLeft' || key === 'ArrowUp') { focusPane((i + panes.length - 1) % panes.length); return true; }
        return false;
      };
    });
    for (const l of early) events.write(`${l}\r\n`);
    const unLog = tab.onLog((l) => events.write(`${stamp(tab.clock())} ${l}\r\n`));
    events.write(`\x1b[2mCluster events and lab messages appear here.\x1b[0m\r\n`);
    main.write('\x1b[1mWelcome.\x1b[0m This is a real Kubernetes cluster in your browser tab. Type \x1b[1mhelp\x1b[0m for the commands.\r\n\r\n');
    const onResize = () => panes.forEach((p) => p.refit());
    window.addEventListener('resize', onResize);
    requestAnimationFrame(onResize);
    main.focus();

    tab.facts('shell', async () => ({ typed: typed.map((t) => t.line) }));

    // ── Nodes bar ──────────────────────────────────────────────────────
    const renderNodes = async () => {
      const list = await tab.kube.get('/api/v1/nodes').catch(() => ({ items: [] }));
      clear(nodesBar);
      for (const n of list.items ?? []) {
        const ready = (n.status?.conditions ?? []).find((c: { type: string }) => c.type === 'Ready')?.status === 'True';
        const off = tab.nodes.failed().includes(n.metadata.name);
        nodesBar.append(h('span.cl-node', { 'data-state': off ? 'off' : ready ? 'ready' : 'notready' }, h('b', {}, n.metadata.name), ` ${off ? (ready ? 'off · Ready' : 'off · NotReady') : ready ? 'Ready' : 'NotReady'}`));
      }
      const m = tab.memory();
      mem.textContent = `Go heap ${m.goHeapMB} MB · wasm ${m.wasmMB} MB${m.jsHeapMB ? ` · JS ${m.jsHeapMB} MB` : ''}`;
    };
    await renderNodes();
    const nodesTimer = setInterval(() => void renderNodes(), 3000);

    // Once the duckeats namespace exists, the watch pane follows it, unless the learner runs their own command there.
    let followed = false;
    const followApp = setInterval(() => {
      if (followed || watch.runningLine !== WATCH_ALL) return;
      void tab.kube.getOr('/api/v1/namespaces/duckeats').then((ns) => {
        if (!ns || followed || watch.runningLine !== WATCH_ALL) return;
        followed = true;
        watch.interrupt();
        setTimeout(() => watch.type(WATCH_APP, true), 300);
      });
    }, 3000);

    // ── Steps ──────────────────────────────────────────────────────────
    // Goals start empty on every boot: a reload starts a new cluster.
    const done = new Map<string, number>();
    let current = 0;
    let last: StepFacts | null = null;
    const typeCmd = (cmd: string) => {
      main.type(cmd);
      main.focus();
    };
    const render = () => {
      clear(steps);
      steps.append(h('nav.cl-parts', { 'aria-label': 'Parts' }, ...PARTS.map((p, i) => {
        const all = p.goals.length > 0 && p.goals.every((g) => done.has(g.id));
        const b = h('button.cl-part-tab', { type: 'button', 'aria-current': i === current ? 'step' : undefined, 'data-done': all ? '1' : undefined, title: p.title }, String(i + 1)) as HTMLButtonElement;
        b.addEventListener('click', () => { current = i; sessionStorage.setItem(PART_KEY, String(i)); render(); });
        return b;
      })));
      const p = PARTS[current];
      steps.append(h('h2.cl-part-title', {}, `${current + 1}. ${p.title}`), h('p.small.muted', {}, `minutes ${p.minutes}`));
      for (const para of p.body) steps.append(prose(para, typeCmd));
      if (p.goals.length) {
        const ul = h('ul.cl-goals');
        for (const g of p.goals) {
          const hint = prose(g.hint, typeCmd);
          hint.classList.add('cl-hint');
          hint.hidden = true;
          const btn = h('button.cl-goal', { type: 'button', 'aria-expanded': 'false' }, h('span.cl-tick', { 'aria-hidden': 'true' }, done.has(g.id) ? '✓' : ''), g.text) as HTMLButtonElement;
          btn.addEventListener('click', () => { hint.hidden = !hint.hidden; btn.setAttribute('aria-expanded', String(!hint.hidden)); });
          ul.append(h('li', { 'data-done': done.has(g.id) ? '1' : undefined }, btn, hint));
        }
        steps.append(h('p.small.muted', {}, 'Goals tick themselves when the cluster shows them. Click a goal for a hint.'), ul);
      } else steps.append(recap(done));
      if (current < PARTS.length - 1) {
        const next = h('button.btn.small', { type: 'button' }, `Next: ${PARTS[current + 1].title}`) as HTMLButtonElement;
        next.addEventListener('click', () => { current++; sessionStorage.setItem(PART_KEY, String(current)); render(); });
        steps.append(next);
      }
    };
    render();
    const check = async () => {
      const f: StepFacts = { p: await tab.allFacts(), typed: [...typed], done, now: tab.clock() };
      last = f;
      let changed = false;
      for (const part of PARTS) for (const g of part.goals) {
        if (done.has(g.id)) continue;
        let ok = false;
        try {
          ok = g.check(f);
        } catch {
          ok = false;
        }
        if (ok) {
          done.set(g.id, tab.clock());
          tab.log(`\x1b[32m✓ ${g.text}\x1b[0m`);
          changed = true;
        }
      }
      if (changed) {
        const p = PARTS[current];
        if (p.goals.length && p.goals.every((g) => done.has(g.id)) && current < PARTS.length - 1) {
          // Move on by itself once the part is complete.
          current++;
          sessionStorage.setItem(PART_KEY, String(current));
        }
        render();
      }
    };
    let checking = false;
    const stepsTimer = setInterval(() => {
      if (checking) return;
      checking = true;
      void check().finally(() => { checking = false; });
    }, 2000);
    (globalThis as unknown as { __cloud90Steps?: unknown }).__cloud90Steps = { done, facts: () => last, parts: PARTS, type: (c: string, run = true) => main.type(c, run) };

    stopAll = () => {
      clearInterval(nodesTimer);
      clearInterval(followApp);
      clearInterval(stepsTimer);
      window.removeEventListener('resize', onResize);
      unLog();
      for (const p of panes) p.dispose();
      tab.stop();
    };
    if (disposed) stopAll();
  }

  return {
    dispose() {
      disposed = true;
      stopAll();
    },
    describe: () => 'Cloud-90 lab',
  };
}

function stamp(ms: number): string {
  return `\x1b[2m${new Date(ms).toTimeString().slice(0, 8)}\x1b[0m`;
}

/** A paragraph where `code` spans become buttons that type the command into the main pane. */
/**
 * A paragraph of a part's text. `code` spans that look like commands become
 * buttons that type the command into the terminal. Lines that start with
 * "- " become a list, so each command can get its own explanation.
 */
function prose(text: string, typeCmd: (c: string) => void): HTMLElement {
  const inline = (line: string, into: HTMLElement): HTMLElement => {
    line.split(/(`[^`]+`)/).forEach((part) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        const cmd = part.slice(1, -1);
        const looksLikeCommand = /^(kubectl|k|psql|git|flux|curl|hey|top|dashboard|node|nuke|cat|ls|cd|sed|mc|load|date|edit|watch|help)\b/.test(cmd);
        if (looksLikeCommand) {
          const b = h('button.cl-cmd', { type: 'button', title: 'Type it into the terminal' }, cmd);
          b.addEventListener('click', () => typeCmd(cmd.replace(/<[^>]+>/g, '')));
          into.append(b);
        } else into.append(h('code', {}, cmd));
      } else into.append(part);
    });
    return into;
  };
  const lines = text.split('\n');
  if (lines.length === 1 && !text.startsWith('- ')) return inline(text, h('p.cl-prose'));
  const box = h('div.cl-prose');
  let list: HTMLElement | null = null;
  for (const line of lines) {
    if (line.startsWith('- ')) {
      if (!list) box.append((list = h('ul.cl-list')));
      list.append(inline(line.slice(2), h('li')));
    } else {
      list = null;
      if (line.trim()) box.append(inline(line, h('p')));
    }
  }
  return box;
}

function secs(done: Map<string, number>, a: string, b: string): string | null {
  const x = done.get(a);
  const y = done.get(b);
  return x && y && y >= x ? `${Math.round((y - x) / 1000)} s` : null;
}

function recap(done: Map<string, number>): HTMLElement {
  const total = PARTS.reduce((n, p) => n + p.goals.length, 0);
  const rows: [string, string][] = [
    ['Goals reached', `${done.size} of ${total}`],
  ];
  const failover = secs(done, 'kill-primary', 'failover');
  if (failover) rows.push(['From power-off to a new primary', failover]);
  const back = secs(done, 'nuke', 'flux-back');
  if (back) rows.push(['From the nuke to the app back from git', back]);
  const restore = secs(done, 'nuke', 'restored');
  if (restore) rows.push(['From the nuke to the restored database', restore]);
  const box = h('div.cl-recap');
  box.append(h('table', {}, h('tbody', {}, ...rows.map(([k, v]) => h('tr', {}, h('th', { scope: 'row' }, k), h('td', {}, v))))));
  const lessons: [string, string][] = [
    ['Kubernetes is a reconciliation loop', 'You deleted a pod and a controller recreated it, because the desired count did not change.'],
    ['A managed database is an operator', 'CloudNativePG turned one manifest into three instances on three nodes with their Secrets, and promoted a replica when its node died.'],
    ['Autoscaling is a feedback loop', 'Metrics drove the autoscaler, replicas followed with a delay, pods waited in Pending when the nodes were full, and scaled down after the load.'],
    ['State lives in etcd, git and backups', 'The nuke emptied etcd of your app. Flux rebuilt the app from git, and only the backup brought the orders back.'],
  ];
  box.append(h('ol.cl-lessons', {}, ...lessons.map(([t, d]) => h('li', {}, h('b', {}, t), h('br'), d))));
  return box;
}

export function partById(id: string): Part | undefined {
  return PARTS.find((p) => p.id === id);
}

export const cloud90Widget: WidgetReg = { id: 'lab:cloud-90', mount: (el) => mountCloud90(el) };
