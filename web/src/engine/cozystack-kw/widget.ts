// The widget of the in-tab Cozystack (Sandbox route #/sandbox/cozystack):
// it boots the platform, shows the real Cozystack console in a frame, the
// three servers with their state, and a terminal with kubectl and psql.
// Heavy parts (the Go programs, PGlite, xterm) load only on mount.

import { clear, h } from '../../core/dom';
import { bi, t } from '../../core/i18n';
import type { Mounted, WidgetReg } from '../../core/types';
import './cozystack-kw.css';

/** Where the published assets live (tools/cozy-wasm/publish.mjs). */
export const ASSETS = '/cozystack-kw/';
/** The kube.wasm of the published node, when the site has one. */
const NODE_JSON = '/rv64/node/node.json';

const L = {
  who: bi('Работать как', 'Act as'),
  starting: bi('Платформа запускается', 'The platform is starting'),
  ready: bi('Платформа работает: консоль и терминал подключены к API Cozystack в этой вкладке.', 'The platform is running. The console and the terminal talk to the Cozystack API in this tab.'),
  failed: bi('Платформа не запустилась', 'The platform did not start'),
  missing: bi('Файлы платформы на этом сайте ещё не опубликованы, поэтому запустить её здесь пока нельзя.', 'The platform files are not published on this site yet.'),
  nodes: bi('Серверы', 'Servers'),
  fail: bi('Выключить сервер', 'Power off'),
  recover: bi('Включить сервер', 'Power on'),
};

export const IDENTITY_LABELS: Record<string, ReturnType<typeof bi>> = {
  'platform-admin': bi('администратор кластера', 'cluster administrator'),
  'root-super-admin': bi('суперадминистратор тенанта root', 'super-administrator of tenant root'),
  'root-admin': bi('администратор тенанта root', 'administrator of tenant root'),
  'root-view': bi('наблюдатель тенанта root', 'viewer of tenant root'),
  'academy-super-admin': bi('суперадминистратор тенанта academy', 'super-administrator of tenant academy'),
  'academy-admin': bi('администратор тенанта academy', 'administrator of tenant academy'),
  'academy-view': bi('наблюдатель тенанта academy', 'viewer of tenant academy'),
  'vellum-super-admin': bi('суперадминистратор тенанта vellum', 'super-administrator of tenant vellum'),
  'nordline-super-admin': bi('суперадминистратор клиента Nordline', 'super-administrator of the customer Nordline'),
  'nordline-admin': bi('администратор клиента Nordline', 'administrator of the customer Nordline'),
  'orders-view': bi('наблюдатель команды «Заказы»', 'viewer of the team Orders'),
};

/** The option text of an identity in the stage's list; a Keycloak user is named with its groups. */
export function identityLabel(i: { id: string; user: string; groups: string[]; name?: string; disabled?: boolean }): string {
  if (i.id.startsWith('kc:')) {
    const groups = i.groups.filter((g) => g !== 'system:authenticated');
    if (i.disabled) return `${i.name ?? i.user} — ${t(bi('пользователь Keycloak, выключен (enabled: false)', 'Keycloak user, disabled (enabled: false)'))}`;
    return `${i.name ?? i.user} — ${t(bi('пользователь Keycloak', 'Keycloak user'))}${groups.length ? ` (${groups.join(', ')})` : ''}`;
  }
  return `${i.user} — ${t(IDENTITY_LABELS[i.id] ?? bi(i.id, i.id))}`;
}

export async function kubeSource(): Promise<{ wasmUrl: string; wasmExecUrl: string; wasmObject?: { base: string; sha256: string; bytes: number; encoding?: 'gzip' | 'zstd' } }> {
  // The platform's own kube.wasm (tools/cozy-wasm/publish.mjs) is the one
  // shrunk with wasm-opt (tools/cozy-wasm/wasm-opt.sh): V8 keeps a module's
  // bytes and compiled code for the life of the page, so it costs the tab
  // less memory, and a streamed compile lets the browser cache the code.
  const own = await fetch(`${ASSETS}kube.wasm`, { method: 'HEAD' }).catch(() => undefined);
  if (own?.ok && /wasm/.test(own.headers.get('content-type') ?? '')) return { wasmUrl: `${ASSETS}kube.wasm`, wasmExecUrl: `${ASSETS}wasm_exec.js` };
  // Otherwise the published node's kube.wasm, a checksummed object the Kubernetes courses share.
  const r = await fetch(NODE_JSON).catch(() => undefined);
  if (r?.ok && /json/.test(r.headers.get('content-type') ?? '')) {
    const b = await r.json() as { objects: string; kubeWasm: { sha256: string; bytes: number }; wasmExec: { sha256: string }; encoding?: 'gzip' | 'zstd' };
    const base = new URL(b.objects, new URL(NODE_JSON, location.href)).href;
    return { wasmUrl: '', wasmExecUrl: `${base}${b.wasmExec.sha256}.js`, wasmObject: { base, sha256: b.kubeWasm.sha256, bytes: b.kubeWasm.bytes, encoding: b.encoding } };
  }
  return { wasmUrl: `${ASSETS}kube.wasm`, wasmExecUrl: `${ASSETS}wasm_exec.js` };
}

export function mountCozystack(root: HTMLElement): Mounted {
  clear(root);
  let disposed = false;
  let stopAll = () => {};
  const status = h('p.small.muted.ckw-status', { role: 'status', 'aria-live': 'polite' }, t(L.starting));
  const who = h('select', { id: 'ckw-who' }) as HTMLSelectElement;
  const nodesBox = h('div.ckw-nodes', { 'aria-label': t(L.nodes) });
  const consoleBox = h('div.ckw-console-box');
  const termBox = h('div.ckw-term');
  root.append(h('div.ckw', {}, h('div.ckw-bar', {}, h('label.sb-field', { for: 'ckw-who' }, h('span', {}, t(L.who)), who), status), nodesBox, consoleBox, termBox));

  void (async () => {
    const head = await fetch(`${ASSETS}cozystack-bundle.json`, { method: 'HEAD' }).catch(() => undefined);
    if (!head?.ok || !/json/.test(head.headers.get('content-type') ?? '')) {
      status.textContent = t(L.missing);
      return;
    }
    const [{ bootCozystack, IDENTITIES }, { mountConsole }, { CozyShell }, { mountTerminal }, { splitArgs }] = await Promise.all([
      import('./platform'), import('./console'), import('./shell'), import('../terminal/widget'), import('../kube-wasm/loader'),
    ]);
    for (const i of IDENTITIES) who.append(h('option', { value: i.id }, `${i.user} — ${t(IDENTITY_LABELS[i.id] ?? bi(i.id, i.id))}`));
    who.value = 'root-admin';
    const identity = () => IDENTITIES.find((i) => i.id === who.value) ?? IDENTITIES[0];
    const marks: string[] = [];
    const tab = await bootCozystack({
      kube: await kubeSource(),
      cozy: `${ASSETS}cozy.wasm`,
      bundle: `${ASSETS}cozystack-bundle.json`,
      onMark: (m, ms) => {
        marks.push(`${m} ${(ms / 1000).toFixed(1)} s`);
        status.textContent = `${t(L.starting)}: ${marks.join(' · ')}`;
      },
      onLog: (l) => console.info(`[cozystack-kw] ${l}`),
    });
    (globalThis as unknown as { __cozystackTab?: unknown }).__cozystackTab = tab;
    if (disposed) return tab.stop();
    status.textContent = `${t(L.ready)} (${marks.at(-1) ?? ''})`;

    const con = mountConsole(consoleBox, tab, identity);
    who.addEventListener('change', () => con.reload());

    // The three servers: Ready state from the API, a switch per server.
    const renderNodes = async () => {
      const r = await tab.kubectl(['get', 'nodes', '-o', 'jsonpath={range .items[*]}{.metadata.name}={.status.conditions[?(@.type=="Ready")].status};{end}']);
      clear(nodesBox);
      for (const item of r.stdout.split(';').filter(Boolean)) {
        const [name, ready] = item.split('=');
        const down = tab.nodes.failed().includes(name);
        const btn = h('button.btn.small.ghost', { type: 'button' }, t(down ? L.recover : L.fail)) as HTMLButtonElement;
        btn.addEventListener('click', () => void (down ? tab.nodes.recover(name) : Promise.resolve(tab.nodes.fail(name))).then(renderNodes));
        nodesBox.append(h('span.ckw-node', { 'data-ready': ready }, h('b', {}, name), ` ${ready === 'True' ? 'Ready' : 'NotReady'} `, btn));
      }
    };
    await renderNodes();
    const timer = setInterval(() => void renderNodes(), 5000);

    const term = await mountTerminal(termBox, { machine: new CozyShell(tab, identity, splitArgs), rows: 16, banner: 'Type help for the commands of this terminal.\r\n' });
    stopAll = () => {
      clearInterval(timer);
      term.dispose();
      con.dispose();
      tab.stop();
    };
    if (disposed) stopAll();
  })().catch((e) => {
    status.textContent = `${t(L.failed)}: ${String(e)}`;
  });

  return {
    dispose() {
      disposed = true;
      stopAll();
    },
    describe: () => status.textContent ?? '',
  };
}

export const cozystackWidget: WidgetReg = { id: 'cozystack.kw', mount: (el) => mountCozystack(el) };

/** A count with its noun in the right form: 1 под, 2 пода, 5 подов; 1 pod, 2 pods. */
export function countOf(n: number, ru: [string, string, string], en: [string, string]): string {
  const m10 = n % 10;
  const m100 = n % 100;
  const form = m10 === 1 && m100 !== 11 ? 0 : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2;
  return `${n}\u00a0${t(bi(ru[form], n === 1 ? en[0] : en[1]))}`;
}
