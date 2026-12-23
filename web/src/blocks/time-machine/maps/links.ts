// Addresses the two maps link to: /<lang>/time-machine/<version>,
// /<lang>/time-machine/map, /<lang>/time-machine/landscape and
// /<lang>/time-machine/task/<id> (or '#/' routes in the standalone Time Machine).

import { localHref } from '../../../core/router';

/** The task pages are in place: task names on the maps link to them. */
export const TASK_PAGES_READY = true;

export const versionHref = (id: string) => localHref(`#/time-machine/${encodeURIComponent(id)}`);
export const taskHref = (id: string) => localHref(`#/time-machine/task/${encodeURIComponent(id)}`);

export function mapHref(q: { feature?: string; v?: string } = {}): string {
  return localHref(`#/time-machine/map${query(q)}`);
}

export function landscapeHref(q: { project?: string; year?: number } = {}): string {
  return localHref(`#/time-machine/landscape${query(q)}`);
}

function query(q: Record<string, string | number | undefined>): string {
  const p = Object.entries(q).filter(([, v]) => v !== undefined && v !== '');
  return p.length ? `?${p.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}` : '';
}

/** The query of an address ('?feature=crd' or '#/time-machine/map?feature=crd' → { feature: 'crd' }). */
export function hashQuery(hash: string): Record<string, string> {
  const i = hash.indexOf('?');
  const out: Record<string, string> = {};
  if (i < 0) return out;
  for (const part of hash.slice(i + 1).split('&')) {
    const [k, v = ''] = part.split('=');
    if (!k) continue;
    try {
      out[decodeURIComponent(k)] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}
