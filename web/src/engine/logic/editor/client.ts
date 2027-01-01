// How the editor reaches the engine: a Web Worker per editor, so a long
// simulation never blocks the page; without workers (tests, old browsers)
// the same protocol answers in the page with a simulation of its own.

import { COURSE_SPECS } from './course';
import { LogicClient, localPort, registerSpecs, type LogicRequest, type LogicResponse } from '../worker';

let registered = false;

/** A request without its id, kept as a union so each request type keeps its own fields. */
export type Req = LogicRequest extends infer R ? (R extends unknown ? Omit<R, 'id'> : never) : never;

export interface Engine {
  call<T = unknown>(req: Req): Promise<T>;
  close(): void;
}

export class EngineError extends Error {
  constructor(readonly info: unknown) {
    super(typeof info === 'string' ? info : (info as { message?: { en?: string } })?.message?.en ?? 'logic engine error');
  }
}

export function openEngine(useWorker = typeof Worker !== 'undefined'): Engine {
  let worker: Worker | null = null;
  let port;
  if (useWorker) {
    try {
      worker = new Worker(new URL('./logic.worker.ts', import.meta.url), { type: 'module', name: 'logic' });
      port = worker;
    } catch {
      worker = null;
    }
  }
  if (!worker) {
    if (!registered) { registerSpecs(COURSE_SPECS); registered = true; }
    port = localPort();
  }
  const client = new LogicClient(port!);
  return {
    async call<T>(req: Req): Promise<T> {
      const r: LogicResponse = await client.call(req as Omit<LogicRequest, 'id'>);
      if (!r.ok) throw new EngineError(r.error);
      return r.result as T;
    },
    close() { worker?.terminate(); },
  };
}
