// A tiny etcd v2 client over the page's bridge into the Go program, enough
// for a kubelet of 2014: read a key and wait for its next change, as
// pkg/tools/etcd_tools_watch.go did (GET /v2/keys/<key>?wait=true&waitIndex=N).

import { httpRequest, type Dial } from '../../cozystack-kw/http';

export interface EtcdNode {
  key: string;
  value?: string;
  modifiedIndex: number;
}

export interface EtcdRead {
  /** Undefined when the key does not exist (error code 100). */
  node?: EtcdNode;
  /** X-Etcd-Index: the store's index when the answer was made. */
  index: number;
}

export interface EtcdChange {
  action: string;
  node: EtcdNode;
}

export class EtcdError extends Error {
  constructor(readonly code: number, message: string) {
    super(`etcd error ${code}: ${message}`);
  }
}

const keyPath = (key: string) => `/v2/keys${key.startsWith('/') ? key : `/${key}`}`;

export class Etcd2 {
  constructor(private dial: Dial) {}

  async get(key: string): Promise<EtcdRead> {
    const r = await httpRequest(this.dial, keyPath(key));
    const index = Number(r.headers.get('x-etcd-index') ?? 0);
    const body = await r.json() as { node?: EtcdNode; errorCode?: number; message?: string };
    if (body.errorCode === 100) return { index };
    if (body.errorCode) throw new EtcdError(body.errorCode, body.message ?? '');
    return { node: body.node, index };
  }

  /** Waits for the first change of `key` at or after waitIndex. Error 401: the index is too old, read again. */
  async wait(key: string, waitIndex: number, signal?: AbortSignal): Promise<EtcdChange> {
    const r = await httpRequest(this.dial, `${keyPath(key)}?wait=true&waitIndex=${waitIndex}`, { signal });
    const body = await r.json() as { action?: string; node?: EtcdNode; errorCode?: number; message?: string };
    if (body.errorCode) throw new EtcdError(body.errorCode, body.message ?? '');
    return { action: body.action ?? 'set', node: body.node ?? { key, modifiedIndex: waitIndex } };
  }

  /**
   * Calls onValue with the key's value now and after every change (undefined
   * when the key is missing or deleted) until the signal aborts.
   */
  async follow(key: string, onValue: (value: string | undefined) => void, signal: AbortSignal, onError: (e: unknown) => void = () => {}): Promise<void> {
    while (!signal.aborted) {
      try {
        const now = await this.get(key);
        onValue(now.node?.value);
        let next = now.index + 1;
        while (!signal.aborted) {
          const ch = await this.wait(key, next, signal);
          onValue(/delete|expire/.test(ch.action) ? undefined : ch.node.value);
          next = ch.node.modifiedIndex + 1;
        }
      } catch (e) {
        if (signal.aborted) return;
        if (!(e instanceof EtcdError && e.code === 401)) onError(e);
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }
}
