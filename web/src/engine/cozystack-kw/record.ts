// What the stage saw the learner do, for the lab facts (facts.ts): the
// commands typed in the terminal (with their output and the identity they ran
// as), the console's requests to the API, the serial console sessions, and
// which applications were ordered through the console or through kubectl.
// One record per page, like the platform itself (stage.ts keeps both).

import type { TypedFact, VmConsoleFact } from './lab-types';

export interface ConsoleRequest {
  method: string;
  path: string;
  who: string;
  at: number;
  status?: number;
}

export interface Ordered {
  /** Resource of apps.cozystack.io (plural), e.g. postgreses. */
  plural: string;
  name: string;
  /** The namespace, when it is known. */
  ns?: string;
  via: 'console' | 'kubectl';
  /** The user name of the identity. */
  who: string;
  at: number;
}

export interface Recorder {
  typed: TypedFact[];
  console: ConsoleRequest[];
  /** Console pages opened (path under the console's base). */
  pages: { path: string; who: string; at: number }[];
  vmSessions: VmConsoleFact['sessions'];
  ordered: Ordered[];
  /** The stage clock: ms since the page started the platform. */
  clock(): number;
}

const t0 = Date.now();

export function newRecorder(): Recorder {
  return { typed: [], console: [], pages: [], vmSessions: [], ordered: [], clock: () => Date.now() - t0 };
}

const MAX = 400;

export function remember<T>(list: T[], item: T): T {
  list.push(item);
  if (list.length > MAX) list.splice(0, list.length - MAX);
  return item;
}

/** Applications created by a kubectl create/apply, from its output lines (`postgres.apps.cozystack.io/reports created`). */
export function orderedByKubectl(stdout: string): { kind: string; name: string }[] {
  const out: { kind: string; name: string }[] = [];
  for (const m of stdout.matchAll(/^([a-z0-9]+)\.apps\.cozystack\.io\/([a-z0-9-]+) (created|serverside-applied)\s*$/gm)) out.push({ kind: m[1], name: m[2] });
  return out;
}

/** An order the console sent: POST to a collection of apps.cozystack.io. */
export function orderedByConsole(method: string, path: string): { plural: string; ns: string } | null {
  const m = /^\/apis\/apps\.cozystack\.io\/v1alpha1\/namespaces\/([^/]+)\/([a-z0-9]+)\/?(\?.*)?$/.exec(path);
  return method.toUpperCase() === 'POST' && m ? { ns: m[1], plural: m[2] } : null;
}
