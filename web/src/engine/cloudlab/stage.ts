// The Kubernetes stage of the workshop: boots kube.wasm and the lab modules in
// this tab, and shows the nodes bar and the terminals on the right of the
// workshop shell. One terminal at the start; the learner opens a second and a
// third one (button or Ctrl+B c) to keep a watch running next to the work.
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
/** `code` spans in the parts' text that start like this are commands the learner can click. */
const COMMAND = /^(kubectl|k|psql|git|flux|curl|hey|dashboard|node|nuke|cat|ls|cd|sed|mc|load|date|edit|watch|help)(?=\s|$)/;
/** At most this many terminals side by side. */
const MAX_TERMINALS = 3;

/** The interface labels of the stage, in the site's language (terminal output stays English). */
export interface CloudStageText {
  loading: string;
  nodes: string;
  smaller: string;
  bigger: string;
  biggerTitle: string;
  /** The button that opens another terminal, and its tooltip. */
  newTerminal: string;
  newTerminalTitle: string;
  /** The title of terminal n: "{n}" is replaced. */
  terminal: string;
  closeTerminal: string;
  /** Shown in a terminal's header while a watch runs. */
  watchHint: string;
  /** The label before the latest lab message in the bar. */
  lastMessage: string;
}

type LabTab = import('./platform').LabTab;
type PaneT = import('./panes').Pane;

const plain = (s: string) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').split('\n')[0];

export function cloudStage(text: CloudStageText): Stage<StepFacts> {
  let stopped = false;
  let tab: LabTab | null = null;
  let typed: TypedLine[] = [];
  let mods: { LabShell: typeof import('./shell').LabShell; Pane: typeof import('./panes').Pane; splitArgs: typeof import('../kube-wasm/loader').splitArgs; shown: typeof import('./shell').shown } | null = null;
  const early: string[] = [];
  let panes: PaneT[] = [];
  let active: PaneT | null = null;
  let renderNodes = async () => {};
  let say: (line: string) => void = (l) => { early.push(l); };
  const stops: (() => void)[] = [];

  return {
    async boot(status) {
      status(text.loading);
      const [{ bootLab }, shellMod, { Pane }, { splitArgs }] = await Promise.all([
        import('./platform'), import('./shell'), import('./panes'), import('../kube-wasm/loader'),
      ]);
      mods = { LabShell: shellMod.LabShell, Pane, splitArgs, shown: shellMod.shown };
      typed = shellMod.typed;
      const marks: string[] = [];
      tab = await bootLab({
        kube: await kubeSource(),
        onMark: (m, ms) => {
          marks.push(`${m} ${(ms / 1000).toFixed(1)} s`);
          status(marks.join(' · '));
        },
        onLog: (l) => say(l),
      });
      (globalThis as unknown as { __cloud90?: unknown }).__cloud90 = tab;
    },

    mount() {
      const lab = tab!;
      const { LabShell, Pane, splitArgs } = mods!;
      let font = Number(localStorage.getItem(FONT_KEY)) || (window.innerWidth >= 1700 ? 16 : 12);
      const prompt = () => `\x1b[32mstudent@cloud\x1b[0m:\x1b[34m${lab.homeFs?.cwd() ?? '~'}\x1b[0m$ `;
      const area = h('div.cl-panes', { 'data-count': '1' });
      const newBtn = h('button.btn.small.cl-new-term', { type: 'button', title: text.newTerminalTitle }, text.newTerminal) as HTMLButtonElement;

      const focusPane = (i: number) => panes[Math.max(0, Math.min(panes.length - 1, i))]?.focus();
      const layout = () => {
        area.dataset.count = String(panes.length);
        panes.forEach((p, i) => {
          p.el.dataset.n = String(i + 1);
          p.onPrefix = (key) => {
            if (/^[1-3]$/.test(key)) { focusPane(Number(key) - 1); return true; }
            if (key === 'c' || key === '%' || key === '"') { openTerminal(); return true; }
            if (key === 'x' && i > 0) { closeTerminal(p); return true; }
            if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'o') { focusPane((i + 1) % panes.length); return true; }
            if (key === 'ArrowLeft' || key === 'ArrowUp') { focusPane((i + panes.length - 1) % panes.length); return true; }
            return false;
          };
        });
        newBtn.disabled = panes.length >= MAX_TERMINALS;
        requestAnimationFrame(() => panes.forEach((p) => p.refit()));
      };
      const makePane = (n: number, closable: boolean): PaneT => {
        const p: PaneT = new Pane({
          title: text.terminal.replace('{n}', String(n)), shell: new LabShell(lab, splitArgs, n), prompt, fontSize: font, watchHint: text.watchHint,
          ...(n === 1 ? { greeting: '\x1b[1mWelcome.\x1b[0m This is a real Kubernetes cluster in your browser tab. Type \x1b[1mhelp\x1b[0m for the commands.\r\n\r\n' } : {}),
          ...(closable ? { onClose: () => closeTerminal(p), closeLabel: text.closeTerminal } : {}),
        });
        p.onFocus = () => { active = p; };
        return p;
      };
      function openTerminal() {
        if (panes.length >= MAX_TERMINALS) return;
        const p = makePane(panes.length + 1, true);
        panes.push(p);
        area.append(p.el);
        layout();
        p.focus();
      }
      function closeTerminal(p: PaneT) {
        const i = panes.indexOf(p);
        if (i <= 0) return;
        panes.splice(i, 1);
        p.dispose();
        p.el.remove();
        if (active === p) active = panes[0];
        layout();
        panes[0].focus();
      }
      newBtn.addEventListener('click', openTerminal);

      const main = makePane(1, false);
      panes = [main];
      active = main;
      area.append(main.el);
      layout();

      const nodesBar = h('div.cl-nodes', { 'aria-label': text.nodes });
      const msg = h('span.small.cl-msg', { role: 'status', 'aria-live': 'polite' });
      const smaller = h('button.btn.small.ghost', { type: 'button', title: text.smaller, 'aria-label': text.smaller }, 'A−');
      const bigger = h('button.btn.small.ghost', { type: 'button', title: text.biggerTitle, 'aria-label': text.bigger }, 'A+');
      const setFont = (px: number) => {
        font = Math.min(24, Math.max(10, px));
        localStorage.setItem(FONT_KEY, String(font));
        for (const p of panes) p.setFontSize(font);
      };
      smaller.addEventListener('click', () => setFont(font - 1));
      bigger.addEventListener('click', () => setFont(font + 1));

      // Lab messages (a goal reached, a node powered off, the summary of hey): the latest one in the bar, the last few in its tooltip.
      const recent: string[] = [];
      say = (l: string) => {
        const line = plain(l);
        // Raw cluster events ("Scheduled pod/orders-db-1 …") mean nothing in the bar; kubectl get events shows them.
        if (!line.trim() || /^[A-Z][A-Za-z]+ [a-z]+\/\S+/.test(line)) return;
        recent.push(line);
        if (recent.length > 8) recent.shift();
        msg.textContent = `${text.lastMessage} ${line}`;
        msg.title = recent.join('\n');
      };
      for (const l of early.splice(0)) say(l);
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
      };

      return h('div.cl-work', {},
        h('div.cl-bar', {}, nodesBar, msg, h('span.cl-spacer'), newBtn, smaller, bigger),
        area);
    },

    async attached() {
      const onResize = () => panes.forEach((p) => p.refit());
      window.addEventListener('resize', onResize);
      stops.push(() => window.removeEventListener('resize', onResize));
      requestAnimationFrame(onResize);
      panes[0]?.focus();
      await renderNodes();
      const nodesTimer = setInterval(() => void renderNodes(), 3000);
      stops.push(() => clearInterval(nodesTimer));
    },

    async facts(done) {
      return { p: await tab!.allFacts(), typed: [...typed], done, now: tab!.clock() };
    },

    clock: () => tab?.clock() ?? Date.now(),

    isCommand: (code) => COMMAND.test(code),

    type(cmd, run) {
      const p = active ?? panes[0];
      if (!p) return;
      if (run === undefined) {
        p.type(cmd);
        p.focus();
      } else p.type(cmd, run);
    },

    focus() {
      (active ?? panes[0])?.focus();
    },

    announce(goal) {
      say(`✓ ${goal}`);
    },

    onFileShown(cb) {
      if (mods) mods.shown.listener = cb;
    },

    dispose() {
      if (mods) mods.shown.listener = undefined;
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

