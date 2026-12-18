// The tab's network for requests from the terminal (curl, database clients
// on external addresses): who answers on which address. MetalLB addresses,
// the tenant ingress, ingress controllers of tenant clusters and the
// external ports of virtual machines register routes here; curl resolves a
// URL to a route and gets its answer.

export interface HttpRequest {
  method: string;
  scheme: 'http' | 'https';
  host: string;
  /** Address the name resolved to, or the address given in the URL. */
  ip: string;
  port: number;
  path: string;
  headers: Record<string, string>;
  body?: string;
}

export interface HttpResponse {
  /** Actual ingress controller pod, when a request passed through ingress-nginx. */
  ingress?: { ns: string; pod: string };
  status: number;
  headers?: Record<string, string>;
  body: string;
  /** Who answered, for the lab facts: 'ingress-nginx tenant-academy', 'pod front/web-…', 'vm billing'. */
  from: string;
}

export interface Route {
  /** Stable id, so a route can be replaced or removed. */
  id: string;
  /** A delegated tenant-cluster route takes precedence over its management proxy. */
  priority?: number;
  /** Matches when set: the host name (exact, or a '*.' suffix), the address, the port. */
  host?: string;
  ip?: string;
  port?: number;
  /** TCP-only services (a database on an external address) answer through tcp instead of http. */
  /** Simulated certificate validation; omitted for routes that manage TLS themselves. */
  tls?: { trusted: boolean; hosts?: string[]; ca?: string };
  /** The certificate as served at the moment of a request, when it can change between syncs (tenant ingress-nginx). */
  tlsOf?: () => Promise<{ trusted: boolean; hosts?: string[]; ca?: string } | undefined>;
  http?: (req: HttpRequest) => Promise<HttpResponse>;
  tcp?: { protocol: string; ns: string; service: string };
}

const routes = new Map<string, Route>();
const names = new Map<string, string>();

export function setRoute(r: Route): void { routes.set(r.id, r); }
export function removeRoute(id: string): void { routes.delete(id); }
export function allRoutes(): Route[] { return [...routes.values()]; }

/** DNS of the tab: a name to an address (sslip.io names resolve by themselves). */
export function setName(host: string, ip: string): void { names.set(host.toLowerCase(), ip); }
export function removeName(host: string): void { names.delete(host.toLowerCase()); }
export function resolveName(host: string): string | undefined {
  const h = host.toLowerCase();
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return h;
  const sslip = h.match(/(\d+)[.-](\d+)[.-](\d+)[.-](\d+)\.sslip\.io$/);
  if (sslip) return sslip.slice(1, 5).join('.');
  const exact = names.get(h);
  if (exact) return exact;
  const wildcard = [...names.keys()].filter((n) => n.startsWith('*.') && h.endsWith(n.slice(1))).sort((a, b) => b.length - a.length)[0];
  return wildcard ? names.get(wildcard) : undefined;
}

export function findRoute(host: string, ip: string, port: number): Route | undefined {
  const hostMatch = (r: Route) => !r.host || r.host === host || (r.host.startsWith('*.') && host.endsWith(r.host.slice(1)));
  const cands = allRoutes().filter((r) => (!r.ip || r.ip === ip) && (!r.port || r.port === port) && hostMatch(r));
  // The most specific route wins: host and address before address only.
  const specificity = (r: Route) => (r.host ? (r.host.startsWith('*.') ? 2 : 4) : 0) + Number(!!r.ip);
  // E4: a delegated tenant-cluster route takes precedence over its management proxy.
  return cands.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || specificity(b) - specificity(a))[0];
}

/**
 * External addresses of virtual machines in PortList mode: cozy-proxy admits
 * only the listed TCP and UDP ports and drops every other packet
 * (packages/apps/vm-instance/templates/service.yaml, v1.8.0), so a client gets
 * no answer at all and its connection times out instead of being refused.
 */
export const droppingIPs = new Set<string>();
