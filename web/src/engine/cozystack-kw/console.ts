// The real Cozystack console (packages/system/dashboard/images/console at
// the bundled release, built with base /cozystack-kw/console/) in a frame of
// the lesson page. Its fetch calls to /api and /apis come here through
// tools/cozy-wasm/console-shim.js and go to kube-apiserver in the tab as the
// chosen identity; /oauth2/userinfo answers with that identity instead of
// Keycloak; /branding/config.json gives the stock title. The serial console
// of a VMInstance (the console's Console tab, a WebSocket to
// subresources.kubevirt.io) is served by the same guest as `virtctl console`
// in the terminal; the VNC tab gets a closed connection with a reason, since
// the tab has no graphical console.

import { bi, t } from '../../core/i18n';
import type { CozystackTab, Identity } from './platform';
import { orderedByConsole, remember, type Recorder } from './record';
import { openVmConsole } from './vm/runtime';
import { observabilityResponse } from './obs/proxy';

export const CONSOLE_PATH = '/cozystack-kw/console/';

interface ShimInit { method?: string; headers?: [string, string][]; body?: unknown; signal?: AbortSignal }

/** A serial line to a guest: keys in, the guest's output back. */
export interface SerialLine {
  key(d: string): string;
  readonly done: boolean;
  start?(): string;
  onOutput?(fn: (text: string) => void): () => void;
  onClose?(fn: () => void): () => void;
  close?(): void;
}

export interface ConsoleHost {
  fetch(path: string, init?: ShimInit): Promise<Response>;
  /** The serial console of a VMI for the console's WebSocket; a string is the reason the connection is refused. */
  serial(ns: string, vmi: string): Promise<SerialLine | string>;
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export function consoleHost(tab: CozystackTab, identity: () => Identity, record?: Recorder): ConsoleHost {
  return {
    async fetch(path, init = {}) {
      const who = identity();
      // A Keycloak user switched off with enabled: false gets no token (shell.ts loginRefused).
      if (who.disabled && /^\/apis?(\/|$)/.test(path)) return json(401, { kind: 'Status', apiVersion: 'v1', status: 'Failure', message: 'Unauthorized', reason: 'Unauthorized', code: 401 });
      const observed = await observabilityResponse(tab, who, path, init.signal);
      if (observed) return observed;
      if (record && /^\/apis?(\/|$)/.test(path)) {
        const req = remember(record.console, { method: (init.method ?? 'GET').toUpperCase(), path, who: who.id, at: record.clock() });
        const order = orderedByConsole(req.method, path.split('?')[0]);
        const r = await forward(tab, path, init, who);
        req.status = r.status;
        if (order && r.status === 201) {
          const body = await r.clone().json().catch(() => ({}));
          remember(record.ordered, { plural: order.plural, ns: order.ns, name: body?.metadata?.name ?? '', via: 'console', who: who.user, at: record.clock() });
        }
        return r;
      }
      if (path.startsWith('/oauth2/userinfo')) return json(200, { user: who.user, email: who.user.includes('@') ? who.user : undefined, groups: who.groups });
      if (path.startsWith('/oauth2/')) return json(404, { message: 'sign-in is simulated by the lesson page' });
      if (path.startsWith('/branding/')) return json(200, { titleText: 'Cozystack' });
      return forward(tab, path, init, who);
    },

    async serial(ns, name) {
      const who = identity();
      if (!who.groups.includes('system:masters')) {
        const r = await tab.client.create('/apis/authorization.k8s.io/v1/subjectaccessreviews', {
          apiVersion: 'authorization.k8s.io/v1', kind: 'SubjectAccessReview',
          spec: { user: who.user, groups: who.groups, resourceAttributes: { verb: 'get', group: 'subresources.kubevirt.io', resource: 'virtualmachineinstances', subresource: 'console', namespace: ns, name } },
        });
        if (!r.status?.allowed) return `virtualmachineinstances.subresources.kubevirt.io "${name}" is forbidden: User "${who.user}" cannot get resource "virtualmachineinstances/console" in API group "subresources.kubevirt.io" in the namespace "${ns}"`;
      }
      const vmi = await tab.client.getOr(`/apis/kubevirt.io/v1/namespaces/${ns}/virtualmachineinstances/${name}`);
      if (!vmi) return `virtualmachineinstance.kubevirt.io "${name}" not found`;
      if (vmi.status?.phase !== 'Running') return `Unable to connect to VM because phase is ${vmi.status?.phase ?? 'Pending'} instead of Running`;
      const session = record ? remember(record.vmSessions, { ns, vm: name, loggedIn: false, at: record.clock() }) : undefined;
      return openVmConsole(tab, vmi, (user) => {
        if (session) { session.loggedIn = true; session.user = user; }
      });
    },
  };
}

function forward(tab: CozystackTab, path: string, init: ShimInit, who: Identity): Promise<Response> {
  let body: string | Uint8Array | undefined;
  if (typeof init.body === 'string') body = init.body;
  else if (init.body instanceof ArrayBuffer) body = new Uint8Array(init.body);
  else if (ArrayBuffer.isView(init.body)) body = new Uint8Array(init.body.buffer, init.body.byteOffset, init.body.byteLength);
  return tab.fetch(path, { method: init.method, headers: init.headers, body, signal: init.signal }, who);
}

/** Said in place of the console when the site has no console build. */
export const CONSOLE_MISSING = bi(
  'Консоли Cozystack в этой сборке сайта нет, поэтому лабораторную проходят во вкладке «Терминал»: kubectl и virtctl работают с той же платформой.',
  'This build of the site has no Cozystack console, so the lab is done in the Terminal tab: kubectl and virtctl work with the same platform.',
);

/**
 * Whether the console build is served at `base`: its index.html loads the shim (tools/cozy-wasm/publish.mjs). A site
 * without it answers the path with its own page, and the frame showed the site's «Такой страницы нет» (persona round
 * 29.12.2026, p31 Arvid: the build in the pod had no web/public/cozystack-kw/console).
 */
export async function consolePublished(base = CONSOLE_PATH): Promise<boolean> {
  try {
    const r = await fetch(`${base}index.html`, { cache: 'no-store' });
    return r.ok && (await r.text()).includes('kw-shim.js');
  } catch {
    return false;
  }
}

/** Mounts the console frame; the host must be installed as window.__cozystackKw before the frame loads. */
export function mountConsole(el: HTMLElement, tab: CozystackTab, identity: () => Identity, base = CONSOLE_PATH, record?: Recorder): { frame: HTMLIFrameElement; missing: Promise<boolean>; reload(): void; dispose(): void } {
  const g = window as unknown as { __cozystackKw?: ConsoleHost };
  g.__cozystackKw = consoleHost(tab, identity, record);
  const frame = document.createElement('iframe');
  frame.className = 'ckw-console';
  frame.title = 'Cozystack console';
  let gone = false;
  // The frame is loaded only once the build is known to be there: a site without it would show its own missing page.
  const missing = consolePublished(base).then((ok) => {
    if (gone) return !ok;
    if (ok) {
      frame.src = `${base}index.html`;
      el.append(frame);
    } else {
      const note = document.createElement('p');
      note.className = 'ckw-console-missing';
      note.setAttribute('role', 'status');
      note.textContent = t(CONSOLE_MISSING);
      el.append(note);
    }
    return !ok;
  });
  // The console is a single-page app: its page is the frame's path under the base, read here as the learner moves.
  let last = '';
  const pages = window.setInterval(() => {
    let path = '';
    try {
      path = frame.contentWindow?.location.pathname ?? '';
    } catch {
      return;
    }
    if (!path.startsWith(base) || path === last) return;
    last = path;
    if (record) remember(record.pages, { path: `/${path.slice(base.length)}`.replace(/^\/+/, '/'), who: identity().id, at: record.clock() });
  }, 400);
  return {
    frame,
    missing,
    reload() {
      if (frame.isConnected) frame.src = `${base}index.html`;
    },
    dispose() {
      gone = true;
      clearInterval(pages);
      frame.src = 'about:blank';
      frame.remove();
      delete g.__cozystackKw;
    },
  };
}
