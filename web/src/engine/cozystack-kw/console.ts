// The real Cozystack console (packages/system/dashboard/images/console at
// the bundled release, built with base /cozystack-kw/console/) in a frame of
// the lesson page. Its fetch calls to /api and /apis come here through
// tools/cozy-wasm/console-shim.js and go to kube-apiserver in the tab as the
// chosen identity; /oauth2/userinfo answers with that identity instead of
// Keycloak; /branding/config.json gives the stock title.

import type { CozystackTab, Identity } from './platform';
import { orderedByConsole, remember, type Recorder } from './record';

export const CONSOLE_PATH = '/cozystack-kw/console/';

interface ShimInit { method?: string; headers?: [string, string][]; body?: unknown; signal?: AbortSignal }

export interface ConsoleHost {
  fetch(path: string, init?: ShimInit): Promise<Response>;
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export function consoleHost(tab: CozystackTab, identity: () => Identity, record?: Recorder): ConsoleHost {
  return {
    async fetch(path, init = {}) {
      const who = identity();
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
  };
}

function forward(tab: CozystackTab, path: string, init: ShimInit, who: Identity): Promise<Response> {
  let body: string | Uint8Array | undefined;
  if (typeof init.body === 'string') body = init.body;
  else if (init.body instanceof ArrayBuffer) body = new Uint8Array(init.body);
  else if (ArrayBuffer.isView(init.body)) body = new Uint8Array(init.body.buffer, init.body.byteOffset, init.body.byteLength);
  return tab.fetch(path, { method: init.method, headers: init.headers, body, signal: init.signal }, who);
}

/** Mounts the console frame; the host must be installed as window.__cozystackKw before the frame loads. */
export function mountConsole(el: HTMLElement, tab: CozystackTab, identity: () => Identity, base = CONSOLE_PATH, record?: Recorder): { frame: HTMLIFrameElement; reload(): void; dispose(): void } {
  const g = window as unknown as { __cozystackKw?: ConsoleHost };
  g.__cozystackKw = consoleHost(tab, identity, record);
  const frame = document.createElement('iframe');
  frame.className = 'ckw-console';
  frame.title = 'Cozystack console';
  frame.src = `${base}index.html`;
  el.append(frame);
  return {
    frame,
    reload() {
      frame.src = `${base}index.html`;
    },
    dispose() {
      frame.src = 'about:blank';
      frame.remove();
      delete g.__cozystackKw;
    },
  };
}
