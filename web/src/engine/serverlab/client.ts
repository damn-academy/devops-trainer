// The course's side of the server lab (design/12-server-lab.md): a company
// installs `deploy/server-lab` next to its copy of the course, and the lesson
// page then offers "on the company's server" as a place to run. The site
// learns about the lab from `server-lab.json` beside index.html; without that
// file nothing here runs and the course works as before.
//
// The lab knows no lessons. It creates a learner's space, opens terminals and
// runs root commands; the page collects facts with the same scripts it sends
// into v86 and judges them with the same code.

import { wireSpec, type LabSpec } from '../../core/lab-spec';

export interface ServerLabConfig {
  /** The lab's API, e.g. https://lab.example.com (no trailing slash). */
  url: string;
  /** How learners sign in: an invitation token, or the company's OIDC. */
  auth: 'invite' | 'oidc';
  /** A name for the place, shown on the run choice: "Acme's servers". */
  name?: string;
}

export interface SpaceMachine {
  name: string;
  ready: boolean;
  ip?: string;
  phase: string;
  note?: string;
  /** An installer machine: "image" on its live media, "disk" once it runs the installed system. */
  bootFrom?: 'image' | 'disk';
}

export interface Space {
  id: string;
  key: string;
  provider: 'kubernetes' | 'byo';
  ready: boolean;
  machines: SpaceMachine[];
  idleEnds?: string;
}

export interface ExecResult {
  out: string;
  err: string;
  exit: number;
}

const TOKEN_KEY = 'dt.serverlab.token';
let configPromise: Promise<ServerLabConfig | null> | null = null;

/** The site's server lab, or null when this copy of the course has none. */
export function serverLabConfig(): Promise<ServerLabConfig | null> {
  if (!configPromise) {
    configPromise = (async () => {
      try {
        const base = typeof document !== 'undefined' ? document.baseURI : globalThis.location?.href;
        const r = await fetch(new URL('server-lab.json', base), { cache: 'no-store' });
        if (!r.ok) return null;
        const c = (await r.json()) as Partial<ServerLabConfig>;
        if (!c.url || typeof c.url !== 'string') return null;
        return { url: c.url.replace(/\/+$/, ''), auth: c.auth === 'oidc' ? 'oidc' : 'invite', name: c.name };
      } catch {
        return null;
      }
    })();
  }
  return configPromise;
}

/**
 * The learner's token. An invitation link carries it once as `lab-invite`
 * (in the query or in the hash route); it is kept in this browser and
 * removed from the address so that it is not shared with a screenshot.
 */
export function labToken(loc: Location | undefined = globalThis.location): string | null {
  try {
    if (loc) {
      const fromQuery = new URLSearchParams(loc.search).get('lab-invite');
      const hashQuery = loc.hash.includes('?') ? new URLSearchParams(loc.hash.slice(loc.hash.indexOf('?') + 1)).get('lab-invite') : null;
      const t = fromQuery || hashQuery;
      if (t) {
        localStorage.setItem(TOKEN_KEY, t);
        const clean = loc.href.replace(/([?&])lab-invite=[^&#]*&?/, '$1').replace(/[?&](#|$)/, '$1');
        history.replaceState(history.state, '', clean);
        return t;
      }
    }
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setLabToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token.trim());
  } catch {
    /* storage may be disabled: the token then lives for this page only */
  }
}

export class ServerLab {
  constructor(readonly cfg: ServerLabConfig, private token: string) {}

  private async call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${this.token}`);
    if (init.body) headers.set('Content-Type', 'application/json');
    const r = await fetch(`${this.cfg.url}${path}`, { ...init, headers, cache: 'no-store' });
    const body = (await r.json().catch(() => ({}))) as T & { error?: string };
    if (!r.ok) throw Object.assign(new Error(body.error || `HTTP ${r.status}`), { status: r.status });
    return body;
  }

  whoami(): Promise<{ user: string; providers: ('kubernetes' | 'byo')[]; idleMinutes: number }> {
    return this.call('/api/v1/whoami');
  }

  /**
   * Creates the space for a lab spec under this key, or returns the one that
   * exists. `provider` picks the lab's backend (its Kubernetes or the
   * company's own servers) when it has both.
   */
  space(key: string, spec: LabSpec, provider?: 'kubernetes' | 'byo'): Promise<Space> {
    return this.call('/api/v1/spaces', { method: 'POST', body: JSON.stringify({ key, spec: wireSpec(spec), provider }) });
  }

  get(id: string): Promise<Space> {
    return this.call(`/api/v1/spaces/${encodeURIComponent(id)}`);
  }

  remove(id: string): Promise<unknown> {
    return this.call(`/api/v1/spaces/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  /** Waits until every machine of the space is ready; `progress` hears each poll. */
  async ready(id: string, progress?: (s: Space) => void, timeoutMs = 10 * 60_000): Promise<Space> {
    const t0 = Date.now();
    for (;;) {
      const s = await this.get(id);
      progress?.(s);
      if (s.ready) return s;
      if (Date.now() - t0 > timeoutMs) throw new Error('the space did not become ready in time');
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  /** A root command on a machine of the space, outside the learner's terminal. */
  exec(id: string, machine: string, cmd: string, stdin?: string, timeout?: number): Promise<ExecResult> {
    return this.call(`/api/v1/spaces/${encodeURIComponent(id)}/exec`, { method: 'POST', body: JSON.stringify({ machine, cmd, stdin, timeout }) });
  }

  /** Switches a further node of the space's kuberoot cluster (kr-2, kr-3…) off or on. */
  power(id: string, machine: string, on: boolean): Promise<{ machine: string; on: boolean }> {
    return this.call(`/api/v1/spaces/${encodeURIComponent(id)}/power`, { method: 'POST', body: JSON.stringify({ machine, on }) });
  }

  /** A machine's serial console as the gateway has read it (installer machines). */
  console(id: string, machine: string): Promise<{ text: string }> {
    return this.call(`/api/v1/spaces/${encodeURIComponent(id)}/console?machine=${encodeURIComponent(machine)}`);
  }

  /** The WebSocket address of a machine's terminal. */
  terminalURL(id: string, machine: string): string {
    const u = new URL(`${this.cfg.url}/api/v1/spaces/${encodeURIComponent(id)}/terminal`);
    u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
    u.searchParams.set('machine', machine);
    u.searchParams.set('access_token', this.token);
    return u.href;
  }
}

/** The lab with the learner's token, or why it cannot be used yet. */
export async function connectServerLab(): Promise<{ lab: ServerLab; user: string } | { error: 'none' | 'token' | string }> {
  const cfg = await serverLabConfig();
  if (!cfg) return { error: 'none' };
  const token = labToken();
  if (!token) return { error: 'token' };
  const lab = new ServerLab(cfg, token);
  try {
    const me = await lab.whoami();
    return { lab, user: me.user };
  } catch (e) {
    // A token the lab no longer accepts (expired sign-in, revoked invitation): sign in again.
    if ((e as { status?: number }).status === 401) return { error: 'token' };
    return { error: (e as Error).message };
  }
}

/**
 * SSO sign-in in a window: the lab runs the OIDC flow and sends the window
 * to the course's server-lab-signin.html with its session, which that page
 * stores here. The course runs with Cross-Origin-Opener-Policy same-origin,
 * so the window cannot talk to this page; the shared storage carries the token.
 */
export function oidcSignIn(cfg: ServerLabConfig): Promise<void> {
  return new Promise((resolve, reject) => {
    const before = labToken();
    const back = new URL('server-lab-signin.html', document.baseURI).href;
    const w = window.open(`${cfg.url}/auth/login?return=${encodeURIComponent(back)}`, 'server-lab-login', 'width=520,height=680');
    if (!w) return reject(new Error('the browser blocked the sign-in window: allow pop-ups for this site'));
    const t0 = Date.now();
    const timer = window.setInterval(() => {
      const now = labToken();
      if (now && now !== before) {
        clearInterval(timer);
        resolve();
      } else if (Date.now() - t0 > 5 * 60_000) {
        clearInterval(timer);
        reject(new Error('the sign-in did not finish within five minutes'));
      }
    }, 500);
  });
}
