// Addresses the two maps link to. They are plain hash strings so the maps do
// not depend on the router: #/time-machine/<version>, #/time-machine/map,
// #/time-machine/landscape and, from milestone 3, #/time-machine/task/<id>.

/** Task pages arrive in milestone 3; until then task names are shown without links. */
export const TASK_PAGES_READY = false;

export const versionHref = (id: string) => `#/time-machine/${encodeURIComponent(id)}`;
export const taskHref = (id: string) => `#/time-machine/task/${encodeURIComponent(id)}`;

export function mapHref(q: { feature?: string; v?: string } = {}): string {
  return `#/time-machine/map${query(q)}`;
}

export function landscapeHref(q: { project?: string; year?: number } = {}): string {
  return `#/time-machine/landscape${query(q)}`;
}

function query(q: Record<string, string | number | undefined>): string {
  const p = Object.entries(q).filter(([, v]) => v !== undefined && v !== '');
  return p.length ? `?${p.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}` : '';
}

/** The query part of a hash ('#/time-machine/map?feature=crd' → { feature: 'crd' }). */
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
