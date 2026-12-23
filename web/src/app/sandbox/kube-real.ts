// The real Kubernetes cluster of the Sandbox (engine/kube-wasm, used as is).
//
// When the build has the in-page cluster (kube-wasm/tab-cluster.ts: one
// kube.wasm control plane and RV64 worker nodes per tab), the page gets a
// terminal of its own: kubectl with the learner's kubeconfig, a few shell
// words to look at it and at the manifests, an editor that writes a manifest
// into the cluster's file system, and the number of worker nodes. Without it
// the published node page (kube-lite/ui/real-cluster.ts: node.html) runs in a
// frame with its own kubectl prompt and one worker node.

import { retryImport } from '../../core/chunk-load';
import { clear, h, icon } from '../../core/dom';
import { bi, fmt, t, type Bi } from '../../core/i18n';
import type { ExecResult, Facts, Machine, Mounted } from '../../core/types';
import { REAL_CLUSTER_PATH } from '../../engine/kube-lite/ui/real-cluster';
import { mountTerminal, type TerminalHandle } from '../../engine/terminal/widget';
import { siteRoot } from '../../core/site-root';

interface KubectlResult { stdout: string; stderr: string; code: number }
interface ClusterStatus { phase: 'idle' | 'starting' | 'ready' | 'failed'; marks: Record<string, number>; nodeUp: boolean; error?: string; workers?: number }
/** The part of TabCluster the Sandbox uses. */
export interface TabClusterApi {
  start(): Promise<void>;
  subscribe(fn: (s: ClusterStatus) => void): () => void;
  kubectl(args: string[], stdin?: string): Promise<KubectlResult>;
  write(path: string, data: string): void;
  ensureWorkers?(n: number): Promise<void>;
  acquire?(owner: string, setup?: { workers?: number }): Promise<string[]>;
}
interface TabClusterModule { tabCluster(): TabClusterApi; kubeconfigFor?(namespace?: string): string; KUBECONFIG?: string }

const TAB_CLUSTER = import.meta.glob<TabClusterModule>('../../engine/kube-wasm/tab-cluster.ts');

/** The build runs the cluster inside the page (not only on the node page in a frame). */
export function inPageCluster(): boolean {
  return Object.keys(TAB_CLUSTER).length > 0;
}

/** Tab memory with n worker nodes, MB: about 3 GB for the first, 2.4 GB for each next (measured, tools/kube-wasm/README.md). */
export function clusterRamMB(workers: number): number {
  return 3000 + Math.max(0, workers - 1) * 2400;
}

export const MAX_WORKERS = 3;

export interface NodeImage { ref: string; note: Bi }

/** Images on the node of the tab, so pods start without a pull. */
export function nodeImages(inPage = inPageCluster()): NodeImage[] {
  const busybox = { ref: 'docker.io/library/busybox:1.37.0', note: bi('оболочка и сотни утилит BusyBox: sh, wget, httpd, nc, sleep', 'a shell and hundreds of BusyBox tools: sh, wget, httpd, nc, sleep') } satisfies NodeImage;
  if (!inPage) return [busybox];
  return [
    busybox,
    { ref: 'trainer/web:1.0', note: bi('учебный веб-сервер курса, который отвечает своим именем и версией', 'the course’s training web server, which answers with its name and version') },
  ];
}

const SAMPLE = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 1
  selector:
    matchLabels: {app: web}
  template:
    metadata:
      labels: {app: web}
    spec:
      containers:
      - name: web
        image: docker.io/library/busybox:1.37.0
        imagePullPolicy: IfNotPresent
        command: [/bin/sh, -c, 'while true; do echo hello from $(hostname); sleep 10; done']
`;

const L = {
  unsupported: bi(
    'Этот браузер не даёт странице общую память между потоками, а без неё кластер не запустится. Откройте страницу в свежем Chrome, Edge или Firefox на компьютере.',
    'This browser does not give the page memory shared between threads, and the cluster cannot start without it. Open the page in a recent Chrome, Edge or Firefox on a computer.',
  ),
  workers: bi('Рабочих узлов', 'Worker nodes'),
  ram: bi('вкладка займёт около {gb} ГБ памяти', 'the tab takes about {gb} GB of memory'),
  start: bi('Запустить кластер', 'Start the cluster'),
  starting: bi('Кластер запускается: {marks}', 'The cluster is starting: {marks}'),
  ready: bi('Кластер работает. Наберите kubectl get nodes.', 'The cluster is running. Type kubectl get nodes.'),
  addingWorkers: bi('Подключаю рабочие узлы: их уже {n} из {want}. Новый узел становится Ready примерно за десять минут.', 'Adding worker nodes: {n} of {want} so far. A new node becomes Ready in about ten minutes.'),
  failed: bi('Кластер не запустился: {e}', 'The cluster did not start: {e}'),
  manifest: bi('Свой манифест', 'Your manifest'),
  manifestName: bi('Имя файла', 'File name'),
  save: bi('Сохранить и применить', 'Save and apply'),
  frameTitle: bi('Настоящий кластер Kubernetes', 'The real Kubernetes cluster'),
};

const PROMPT = '\x1b[32mlearner@kube-tab\x1b[0m:\x1b[34m~\x1b[0m$ ';
const HELP = `kubectl <args>         runs against the cluster of this tab, e.g. kubectl get nodes -o wide
cat ~/.kube/config     the kubeconfig kubectl uses
ls                     your manifests (written by the editor above the terminal)
cat <file>             print a manifest
kubectl apply -f <file>
clear                  clear the screen
`;

/** A tiny shell over the cluster: kubectl, the kubeconfig and the manifests the page wrote. */
export class KubeTabShell implements Machine {
  readonly kind = 'vm' as const;
  readonly id = 'kube-tab';
  readonly files = new Map<string, string>();
  constructor(private cluster: Pick<TabClusterApi, 'kubectl'>, private kubeconfig: string, private split: (line: string) => string[], private dir = '/root') {}

  prompt(): string {
    return PROMPT;
  }
  complete(line: string): string[] {
    const word = line.split(/\s+/).pop() ?? '';
    return [...this.files.keys(), '~/.kube/config'].filter((f) => f.startsWith(word));
  }
  /** Path inside the cluster's file system for a file name or path the learner typed. */
  path(name: string): string {
    if (name.startsWith('/')) return name;
    return `${this.dir}/${name.replace(/^~\//, '').replace(/^\.\//, '')}`;
  }
  async exec(line: string): Promise<ExecResult> {
    const args = this.split(line.trim());
    const [cmd, ...rest] = args;
    if (!cmd) return { out: '', exit: 0 };
    if (cmd === 'help') return { out: HELP, exit: 0 };
    if (cmd === 'clear') return { out: '', exit: 0, effects: [{ kind: 'clear' }] };
    if (cmd === 'ls') return { out: [...this.files.keys()].join('  ') + (this.files.size ? '\n' : ''), exit: 0 };
    if (cmd === 'cat') {
      const name = rest[0] ?? '';
      if (name.replace(/^~\//, '') === '.kube/config') return { out: this.kubeconfig, exit: 0 };
      const text = this.files.get(name.replace(/^~\//, '').replace(/^\.\//, ''));
      return text === undefined ? { out: `cat: ${name}: No such file or directory\n`, exit: 1 } : { out: text, exit: 0 };
    }
    if (cmd !== 'kubectl') return { out: `${cmd}: command not found (type help)\n`, exit: 127 };
    // -f <file>: the manifests live in the cluster's own file system.
    const mapped = rest.map((a, i) => (i > 0 && (rest[i - 1] === '-f' || rest[i - 1] === '--filename') && a !== '-' && !/^https?:/.test(a) ? this.path(a) : a));
    const r = await this.cluster.kubectl(mapped);
    return { out: r.stdout + r.stderr, exit: r.code };
  }
  async facts(): Promise<Facts> {
    return { schema: 'dt.facts/v1', env: { kind: 'vm', machine: this.id, kernel: 'kube.wasm', at: new Date().toISOString() }, user: { name: 'learner', uid: 1000, gid: 1000 }, cwd: '~', hostname: 'kube-tab', vars: {}, procs: [], files: {}, term: {} };
  }
  async snapshot(): Promise<unknown> {
    return null;
  }
  async restore(): Promise<void> {}
  on(): () => void {
    return () => {};
  }
  dispose(): void {}
}

export interface KubeSandbox extends Mounted {
  reset(): Promise<void>;
}

const supported = () => typeof SharedArrayBuffer !== 'undefined' && globalThis.crossOriginIsolated === true;

/** The node count picker, shown before the start: the memory each choice takes. */
export function workersPicker(): { el: HTMLElement; value(): number } {
  const select = h('select', { id: 'sb-workers' }, ...Array.from({ length: MAX_WORKERS }, (_, i) => h('option', { value: String(i + 1) }, String(i + 1)))) as HTMLSelectElement;
  const ram = h('span.small.muted');
  const update = () => (ram.textContent = t(fmt(L.ram, { gb: (clusterRamMB(Number(select.value)) / 1000).toFixed(1).replace('.', t(bi(',', '.'))) })));
  select.addEventListener('change', update);
  update();
  return { el: h('label.sb-field', { for: 'sb-workers' }, h('span', {}, t(L.workers)), select, ram), value: () => Number(select.value) };
}

export function mountKubeSandbox(root: HTMLElement, workers: number): KubeSandbox {
  clear(root);
  if (!supported()) {
    root.append(h('p.sb-note', {}, t(L.unsupported)));
    return { dispose() {}, async reset() {} };
  }
  if (!inPageCluster()) return mountFrame(root);
  return mountInPage(root, workers);
}

function mountFrame(root: HTMLElement): KubeSandbox {
  const src = new URL(`${REAL_CLUSTER_PATH}&auto=0`, siteRoot()).href;
  const frame = h('iframe.sb-frame', { src, title: t(L.frameTitle), allow: 'cross-origin-isolated' }) as HTMLIFrameElement;
  root.append(frame);
  return {
    async reset() {
      frame.src = src;
    },
    dispose() {
      frame.src = 'about:blank';
      frame.remove();
    },
  };
}

function mountInPage(root: HTMLElement, workers: number): KubeSandbox {
  let disposed = false;
  let term: TerminalHandle | null = null;
  let cluster: TabClusterApi | null = null;
  let shell: KubeTabShell | null = null;
  let unsubscribe = () => {};
  const status = h('p.small.muted.sb-status', { role: 'status', 'aria-live': 'polite' });
  const nameInput = h('input', { id: 'sb-manifest-name', value: 'web.yaml', spellcheck: 'false', autocomplete: 'off' }) as HTMLInputElement;
  const text = h('textarea.sb-manifest', { spellcheck: 'false', rows: 12, 'aria-label': t(L.manifest) }, SAMPLE) as HTMLTextAreaElement;
  const save = h('button.btn.small', { type: 'button', disabled: true }, icon('upload'), t(L.save)) as HTMLButtonElement;
  const editor = h('details.sb-editor', {}, h('summary', {}, t(L.manifest)), h('label.sb-field', { for: 'sb-manifest-name' }, h('span', {}, t(L.manifestName)), nameInput), text, save);
  const box = h('div.sb-term');
  root.append(status, editor, box);

  save.addEventListener('click', () => {
    if (!cluster || !shell || !term) return;
    const name = nameInput.value.trim().replace(/[^\w.-]/g, '') || 'manifest.yaml';
    shell.files.set(name, text.value);
    cluster.write(shell.path(name), text.value);
    void term.run(`kubectl apply -f ${name}`);
  });

  void (async () => {
    const [mod, { splitArgs }] = await Promise.all([retryImport(Object.values(TAB_CLUSTER)[0]), import('../../engine/kube-wasm/loader')]);
    if (disposed) return;
    cluster = mod.tabCluster();
    const kubeconfig = mod.kubeconfigFor?.() ?? '';
    shell = new KubeTabShell(cluster, kubeconfig, splitArgs);
    unsubscribe = cluster.subscribe((s) => {
      if (s.phase === 'failed') status.textContent = t(fmt(L.failed, { e: s.error ?? '' }));
      else if (s.phase !== 'ready') status.textContent = t(fmt(L.starting, { marks: Object.entries(s.marks).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)} s`).join(' · ') || '…' }));
      else if ((s.workers ?? 1) < workers) status.textContent = t(fmt(L.addingWorkers, { n: s.workers ?? 1, want: workers }));
      else status.textContent = t(L.ready);
    });
    await cluster.start();
    if (disposed) return;
    term = await mountTerminal(box, { machine: shell, rows: 20, banner: 'Type help for the commands of this terminal.\r\n' });
    save.disabled = false;
    term.focus();
    if (workers > 1) void cluster.ensureWorkers?.(workers);
  })().catch((e) => {
    status.textContent = t(fmt(L.failed, { e: String(e) }));
  });

  return {
    async reset() {
      if (!cluster || !term) return;
      // The cluster is shared by the tab: taking it over as the Sandbox removes every object a previous owner left.
      await cluster.acquire?.('sandbox', { workers });
      shell?.files.clear();
      term.reset();
    },
    dispose() {
      disposed = true;
      unsubscribe();
      term?.dispose();
    },
  };
}
