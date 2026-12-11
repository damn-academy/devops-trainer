// The Kubernetes stage of the cloud workshop: boots kube.wasm and the lab
// modules in this tab, and shows the nodes bar and three terminal panes (main
// shell, a watch pane, the events pane) on the right of the workshop shell.
// Goal facts are the lab's fact providers plus the commands typed. Heavy parts
// (kube.wasm, xterm) load only when the shell calls boot().

import { clear, h } from '../../core/dom';
import type { Stage } from '../workshop/types';
import type { StepFacts, TypedLine } from './steps';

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
/** `code` spans in the parts' text that start like this are commands the learner can click. */
const COMMAND = /^(kubectl|k|psql|git|flux|curl|hey|top|dashboard|node|nuke|cat|ls|cd|sed|mc|load|date|edit|watch|help)\b/;

/** The interface labels of the stage, in the site's language (terminal output stays English). */
export interface CloudStageText {
  loading: string;
  nodes: string;
  smaller: string;
  bigger: string;
  biggerTitle: string;
}

type LabTab = import('./platform').LabTab;
type PaneT = import('./panes').Pane;

export function cloudStage(text: CloudStageText): Stage<StepFacts> {
  let stopped = false;
  let tab: LabTab | null = null;
  let typed: TypedLine[] = [];
  let mods: { LabShell: typeof import('./shell').LabShell; Pane: typeof import('./panes').Pane; splitArgs: typeof import('../kube-wasm/loader').splitArgs } | null = null;
  const early: string[] = [];
  let main: PaneT | null = null;
  let watch: PaneT | null = null;
  let panes: PaneT[] = [];
  let renderNodes = async () => {};
  const stops: (() => void)[] = [];

  return {
    async boot(status) {
      status(text.loading);
      const [{ bootLab }, shellMod, { Pane }, { splitArgs }] = await Promise.all([
        import('./platform'), import('./shell'), import('./panes'), import('../kube-wasm/loader'),
      ]);
      mods = { LabShell: shellMod.LabShell, Pane, splitArgs };
      typed = shellMod.typed;
      const marks: string[] = [];
      tab = await bootLab({
        kube: await kubeSource(),
        onMark: (m, ms) => {
          marks.push(`${m} ${(ms / 1000).toFixed(1)} s`);
          status(marks.join(' · '));
        },
        onLog: (l) => early.push(l),
      });
      (globalThis as unknown as { __cloud90?: unknown }).__cloud90 = tab;
    },

    mount() {
      const lab = tab!;
      const { LabShell, Pane, splitArgs } = mods!;
      let font = Number(localStorage.getItem(FONT_KEY)) || (window.innerWidth >= 1700 ? 16 : 12);
      const prompt = () => `\x1b[32mstudent@cloud\x1b[0m:\x1b[34m${lab.homeFs?.cwd() ?? '~'}\x1b[0m$ `;
      main = new Pane({ title: '1 · shell', shell: new LabShell(lab, splitArgs), prompt, fontSize: font });
      watch = new Pane({ title: '2 · watch', shell: new LabShell(lab, splitArgs), prompt, autorun: WATCH_ALL, fontSize: font });
      const events = new Pane({ title: '3 · events', fontSize: font });
      panes = [main, watch, events];
      const nodesBar = h('div.cl-nodes', { 'aria-label': text.nodes });
      const mem = h('span.small.muted.cl-mem');
      const smaller = h('button.btn.small.ghost', { type: 'button', title: text.smaller, 'aria-label': text.smaller }, 'A−');
      const bigger = h('button.btn.small.ghost', { type: 'button', title: text.biggerTitle, 'aria-label': text.bigger }, 'A+');
      const setFont = (px: number) => {
        font = Math.min(24, Math.max(10, px));
        localStorage.setItem(FONT_KEY, String(font));
        for (const p of panes) p.setFontSize(font);
      };
      smaller.addEventListener('click', () => setFont(font - 1));
      bigger.addEventListener('click', () => setFont(font + 1));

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
      const unLog = lab.onLog((l) => events.write(`${stamp(lab.clock())} ${l}\r\n`));
      stops.push(unLog);
      events.write(`\x1b[2mCluster events and lab messages appear here.\x1b[0m\r\n`);
      main.write('\x1b[1mWelcome.\x1b[0m This is a real Kubernetes cluster in your browser tab. Type \x1b[1mhelp\x1b[0m for the commands.\r\n\r\n');
      lab.facts('shell', async () => ({ typed: typed.map((x) => x.line) }));

      // ── Nodes bar ──
      renderNodes = async () => {
        const list = await lab.kube.get('/api/v1/nodes').catch(() => ({ items: [] }));
        clear(nodesBar);
        for (const n of list.items ?? []) {
          const ready = (n.status?.conditions ?? []).find((c: { type: string }) => c.type === 'Ready')?.status === 'True';
          const off = lab.nodes.failed().includes(n.metadata.name);
          nodesBar.append(h('span.cl-node', { 'data-state': off ? 'off' : ready ? 'ready' : 'notready' }, h('b', {}, n.metadata.name), ` ${off ? (ready ? 'off · Ready' : 'off · NotReady') : ready ? 'Ready' : 'NotReady'}`));
        }
        const m = lab.memory();
        mem.textContent = `Go heap ${m.goHeapMB} MB · wasm ${m.wasmMB} MB${m.jsHeapMB ? ` · JS ${m.jsHeapMB} MB` : ''}`;
      };

      return h('div.cl-work', {},
        h('div.cl-bar', {}, nodesBar, h('span.cl-spacer'), mem, smaller, bigger),
        h('div.cl-panes', {}, h('div.cl-main', {}, main.el), h('div.cl-side', {}, watch.el, events.el)));
    },

    async attached() {
      const lab = tab!;
      const w = watch!;
      const onResize = () => panes.forEach((p) => p.refit());
      window.addEventListener('resize', onResize);
      stops.push(() => window.removeEventListener('resize', onResize));
      requestAnimationFrame(onResize);
      main!.focus();
      await renderNodes();
      const nodesTimer = setInterval(() => void renderNodes(), 3000);
      stops.push(() => clearInterval(nodesTimer));
      // Once the duckeats namespace exists, the watch pane follows it, unless the learner runs their own command there.
      let followed = false;
      const followApp = setInterval(() => {
        if (followed || w.runningLine !== WATCH_ALL) return;
        void lab.kube.getOr('/api/v1/namespaces/duckeats').then((ns) => {
          if (!ns || followed || w.runningLine !== WATCH_ALL) return;
          followed = true;
          w.interrupt();
          setTimeout(() => w.type(WATCH_APP, true), 300);
        });
      }, 3000);
      stops.push(() => clearInterval(followApp));
    },

    async facts(done) {
      return { p: await tab!.allFacts(), typed: [...typed], done, now: tab!.clock() };
    },

    clock: () => tab?.clock() ?? Date.now(),

    isCommand: (code) => COMMAND.test(code),

    type(cmd, run) {
      if (!main) return;
      if (run === undefined) {
        main.type(cmd);
        main.focus();
      } else main.type(cmd, run);
    },

    announce(goal) {
      tab?.log(`\x1b[32m✓ ${goal}\x1b[0m`);
    },

    dispose() {
      for (const s of stops.splice(0)) s();
      for (const p of panes) p.dispose();
      panes = [];
      if (tab && !stopped) {
        stopped = true;
        tab.stop();
      }
    },
  };
}

function stamp(ms: number): string {
  return `\x1b[2m${new Date(ms).toTimeString().slice(0, 8)}\x1b[0m`;
}
