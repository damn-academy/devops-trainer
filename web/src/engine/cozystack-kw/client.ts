// A small Kubernetes REST client for the emulated controllers of the tab,
// on top of a fetch-like function (http.ts over kube.wasm's plain listener,
// where a request without credentials acts as the cluster admin).

export type KFetch = (path: string, init?: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal }) => Promise<Response>;

// Kubernetes objects are open-ended JSON; the controllers read and write a few fields.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Obj = Record<string, any>;

export class ApiError extends Error {
  constructor(readonly status: number, readonly body: string) {
    super(`HTTP ${status}: ${body.slice(0, 300)}`);
  }
}

// Informers of an API the tab has not registered yet (crd-families.ts) wait
// for it instead of asking every second; registering CRDs wakes them.
const apiWaiters = new Set<() => void>();
/** Wakes the informers waiting for an API that did not exist. */
export function apisChanged(): void {
  for (const wake of [...apiWaiters]) wake();
}

export class Kube {
  constructor(private f: KFetch) {}

  async req(method: string, path: string, body?: unknown, contentType = 'application/json'): Promise<Obj> {
    // 429 comes while the apiserver's storage for a new CRD (re)initializes: retry with backoff, as client-go does.
    for (let attempt = 0; ; attempt++) {
      const r = await this.f(path, { method, headers: body === undefined ? { Accept: 'application/json' } : { 'Content-Type': contentType, Accept: 'application/json' }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
      const text = await r.text();
      if (r.status === 429 && attempt < 10) {
        const after = Number(r.headers.get('retry-after')) || 1;
        await new Promise((res) => setTimeout(res, Math.min(5, after) * 1000 * (attempt < 3 ? 0.5 : 1)));
        continue;
      }
      if (!r.ok) throw new ApiError(r.status, text);
      return text ? JSON.parse(text) : {};
    }
  }
  /** One request without the retry on 429: the caller reads the status itself (kubectl drain's evictions). */
  async raw(method: string, path: string, body?: unknown): Promise<{ status: number; text: string }> {
    const r = await this.f(path, { method, headers: body === undefined ? { Accept: 'application/json' } : { 'Content-Type': 'application/json', Accept: 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, text: await r.text() };
  }
  get(path: string): Promise<Obj> { return this.req('GET', path); }
  async getOr(path: string): Promise<Obj | undefined> {
    try {
      return await this.get(path);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return undefined;
      throw e;
    }
  }
  create(path: string, obj: Obj): Promise<Obj> { return this.req('POST', path, obj); }
  /**
   * Creates the object unless it exists (undefined then). It looks first:
   * the API server runs quota admission before it notices that the name is
   * taken, so a create that ends in 409 still adds the object's requests to
   * the namespace's ResourceQuota status, and nothing takes them back until
   * kube-controller-manager's full resync (5 minutes). Emulators that ensured
   * their pods and claims every round filled a tenant's quota this way while
   * the live objects took a fraction of it (the capstone's failover).
   */
  async ensure(path: string, obj: Obj): Promise<Obj | undefined> {
    const name = obj.metadata?.name;
    if (name && await this.getOr(`${path.replace(/\?.*$/, '')}/${encodeURIComponent(name)}`)) return undefined;
    try {
      return await this.create(path, obj);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) return undefined;
      throw e;
    }
  }
  merge(path: string, patch: Obj): Promise<Obj> { return this.req('PATCH', path, patch, 'application/merge-patch+json'); }
  async del(path: string, body?: Obj): Promise<void> {
    try {
      await this.req('DELETE', path, body);
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) throw e;
    }
  }

  /**
   * List, then watch from the list's resourceVersion; relists when the watch
   * ends or expires. Calls onEvent for every object (ADDED for the listed
   * ones). Returns a stop function.
   */
  informer(path: string, onEvent: (type: 'ADDED' | 'MODIFIED' | 'DELETED', obj: Obj) => void | Promise<void>): () => void {
    const ctrl = new AbortController();
    let missing = 0;
    const run = async () => {
      while (!ctrl.signal.aborted) {
        try {
          const list = await this.get(path);
          missing = 0;
          if (ctrl.signal.aborted) return;
          for (const o of list.items ?? []) {
            if (ctrl.signal.aborted) return;
            await onEvent('ADDED', o);
          }
          if (ctrl.signal.aborted) return;
          const sep = path.includes('?') ? '&' : '?';
          const r = await this.f(`${path}${sep}watch=1&allowWatchBookmarks=true&resourceVersion=${list.metadata.resourceVersion}`, { signal: ctrl.signal });
          if (!r.ok || !r.body) throw new ApiError(r.status, await r.text());
          const reader = r.body.getReader();
          const dec = new TextDecoder();
          let buf = '';
          try {
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              buf += dec.decode(value, { stream: true });
              let nl: number;
              while ((nl = buf.indexOf('\n')) >= 0) {
                const line = buf.slice(0, nl).trim();
                buf = buf.slice(nl + 1);
                if (!line) continue;
                const ev = JSON.parse(line) as { type: string; object: Obj };
                if (ev.type === 'ERROR') throw new Error(JSON.stringify(ev.object));
                if (ev.type === 'ADDED' || ev.type === 'MODIFIED' || ev.type === 'DELETED') await onEvent(ev.type, ev.object);
              }
            }
          } finally {
            // A 410 ERROR event or a failed callback must close the old watch
            // before relisting; otherwise its Go stream and informer stay live.
            await reader.cancel().catch(() => {});
            reader.releaseLock();
          }
        } catch (e) {
          if (ctrl.signal.aborted) return;
          if (e instanceof ApiError && e.status === 404) {
            // No such resource yet: back off up to 30 s, or until CRDs are registered.
            missing++;
            await new Promise<void>((resolve) => {
              const wake = () => { apiWaiters.delete(wake); clearTimeout(timer); resolve(); };
              const timer = setTimeout(wake, Math.min(1000 * 2 ** (missing - 1), 30_000));
              apiWaiters.add(wake);
              ctrl.signal.addEventListener('abort', wake, { once: true });
            });
            continue;
          }
          console.warn(`informer ${path}: ${String(e)}`);
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    };
    void run();
    return () => ctrl.abort();
  }
}

/** The API path of an object or a collection. */
export function apiPath(apiVersion: string, plural: string, namespace?: string, name?: string, sub?: string): string {
  const base = apiVersion.includes('/') ? `/apis/${apiVersion}` : `/api/${apiVersion}`;
  return `${base}${namespace ? `/namespaces/${namespace}` : ''}/${plural}${name ? `/${name}` : ''}${sub ? `/${sub}` : ''}`;
}

export const now = (): string => new Date().toISOString().replace(/\.\d+Z$/, 'Z');

/** Sets a condition the way apimachinery's meta.SetStatusCondition does: the transition time changes only with the status. */
export function setCondition(conds: Obj[] | undefined, c: { type: string; status: string; reason: string; message: string; observedGeneration?: number }): Obj[] {
  const list = [...(conds ?? [])];
  const i = list.findIndex((x) => x.type === c.type);
  const prev = i >= 0 ? list[i] : undefined;
  const next = { ...c, lastTransitionTime: prev && prev.status === c.status ? prev.lastTransitionTime : now() };
  if (i >= 0) list[i] = next;
  else list.push(next);
  return list;
}
