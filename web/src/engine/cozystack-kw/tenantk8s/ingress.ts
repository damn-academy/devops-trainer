import { type Kube, type Obj } from '../client';
import { setRoute, removeRoute, setName, type HttpRequest, type HttpResponse } from '../net/routes';
import { appendLog } from '../obs/logs';
import { issuedCa } from './certmanager';
const registered = new Map<string, Set<string>>();
export const nginxPage = '<!DOCTYPE html>\n<html>\n<head><title>Welcome to nginx!</title></head>\n<body><h1>Welcome to nginx!</h1></body>\n</html>\n';
export async function serveIngress(kube: Kube, cluster: string, request: HttpRequest): Promise<HttpResponse> {
  const ingresses = ((await kube.get('/apis/networking.k8s.io/v1/ingresses')).items ?? []).filter((i: Obj) => !i.spec.ingressClassName || i.spec.ingressClassName === 'nginx');
  const controller = `ingress-nginx ${cluster}`;
  const error = (status: number, title: string): HttpResponse => ({ status, from: controller, headers: { server: 'nginx', 'content-type': 'text/html' }, body: `<html>\r\n<head><title>${status} ${title}</title></head>\r\n<body>\r\n<center><h1>${status} ${title}</h1></center>\r\n<hr><center>nginx</center>\r\n</body>\r\n</html>\r\n` });
  // nginx src/http/ngx_http_special_response.c error pages; ingress-nginx returns 503 with no endpoints.
  const candidates = ingresses.flatMap((ingress: Obj) => (ingress.spec.rules ?? []).filter((r: Obj) => !r.host || r.host === request.host).flatMap((rule: Obj) => (rule.http?.paths ?? []).filter((p: Obj) => p.pathType === 'Exact' ? request.path.split('?')[0] === p.path : request.path.split('?')[0] === (p.path ?? '/') || request.path.split('?')[0].startsWith((p.path ?? '/').replace(/\/$/, '') + '/')).map((path: Obj) => ({ ingress, path }))));
  candidates.sort((a: Obj, b: Obj) => (b.path.path?.length ?? 0) - (a.path.path?.length ?? 0));
  const matched = candidates[0];
  if (!matched) return error(404, 'Not Found');
  // ingress-nginx: an Ingress with TLS for the host redirects plain HTTP with 308 unless ssl-redirect is "false".
  if (request.scheme === 'http' && (matched.ingress.spec.tls ?? []).some((t: Obj) => (t.hosts ?? []).includes(request.host)) && matched.ingress.metadata.annotations?.['nginx.ingress.kubernetes.io/ssl-redirect'] !== 'false') {
    return { status: 308, from: controller, headers: { server: 'nginx', location: `https://${request.host}${request.path}`, 'content-type': 'text/html' }, body: '<html>\r\n<head><title>308 Permanent Redirect</title></head>\r\n<body>\r\n<center><h1>308 Permanent Redirect</h1></center>\r\n<hr><center>nginx</center>\r\n</body>\r\n</html>\r\n' };
  }
  const ns = matched.ingress.metadata.namespace;
  const svc = await kube.getOr(`/api/v1/namespaces/${ns}/services/${matched.path.backend.service.name}`);
  const port = matched.path.backend.service.port;
  if (!svc || !svc.spec.ports?.some((p: Obj) => port?.number !== undefined ? p.port === port.number : p.name === port?.name) || !Object.keys(svc.spec.selector ?? {}).length) return error(503, 'Service Temporarily Unavailable');
  const pods = (await kube.get(`/api/v1/namespaces/${ns}/pods`)).items ?? [];
  const pod = pods.find((p: Obj) => !p.metadata.deletionTimestamp && Object.entries(svc.spec.selector).every(([k, v]) => p.metadata.labels?.[k] === v) && p.status?.conditions?.some((c: Obj) => c.type === 'Ready' && c.status === 'True'));
  if (!pod) return error(503, 'Service Temporarily Unavailable');
  let body = nginxPage;
  for (const mount of pod.spec.containers?.[0]?.volumeMounts ?? []) {
    if (!String(mount.mountPath).startsWith('/usr/share/nginx/html')) continue;
    const volume = pod.spec.volumes?.find((v: Obj) => v.name === mount.name);
    if (volume?.configMap) body = (await kube.getOr(`/api/v1/namespaces/${ns}/configmaps/${volume.configMap.name}`))?.data?.['index.html'] ?? body;
  }
  // nginx default combined access_log format (ngx_http_log_module).
  appendLog(`${cluster}/${ns}`, pod.metadata.name, pod.spec.containers[0].name, `${request.ip} - - [${new Date().toUTCString().replace(/^[^,]+, (\d+) (\w+) (\d+) (.*) GMT$/, '$1/$2/$3:$4 +0000')}] "${request.method} ${request.path} HTTP/1.1" 200 ${new TextEncoder().encode(body).length} "-" "curl"`);
  return { status: 200, body, from: `pod ${cluster}/${ns}/${pod.metadata.name}`, headers: { server: 'nginx', 'content-type': 'text/html' } };
}
/** The certificate ingress-nginx serves for a host: the issued one of the Ingress whose tls names it, else its self-signed default. */
async function servedTls(kube: Kube, ingresses: Obj[], host: string): Promise<{ trusted: boolean; hosts?: string[]; ca?: string }> {
  const entry = ingresses.flatMap((i: Obj) => (i.spec.tls ?? []).map((t: Obj) => ({ ns: i.metadata.namespace, t }))).find((x: Obj) => (x.t.hosts ?? []).includes(host) && x.t.secretName);
  const ca = entry ? await issuedCa(kube, entry.ns, entry.t.secretName) : undefined;
  return ca ? { trusted: false, hosts: entry!.t.hosts, ca } : { trusted: false };
}
export async function syncIngress(kube: Kube, cluster: string, options: Obj): Promise<void> {
  const previous = registered.get(cluster) ?? new Set<string>();
  const next = new Set<string>();
  if (options.enabled) {
    // Cozystack v1.8 kubernetes/templates/helmreleases/ingress-nginx.yaml:
    // controller runs in cozy-ingress-nginx and selects workers with the ingress role.
    await kube.ensure('/api/v1/namespaces', { apiVersion: 'v1', kind: 'Namespace', metadata: { name: 'cozy-ingress-nginx' } });
    await kube.req('PATCH', '/apis/apps/v1/namespaces/cozy-ingress-nginx/daemonsets/ingress-nginx-controller?fieldManager=e4-ingress&force=true', { apiVersion: 'apps/v1', kind: 'DaemonSet', metadata: { name: 'ingress-nginx-controller', namespace: 'cozy-ingress-nginx' }, spec: { selector: { matchLabels: { app: 'ingress-nginx' } }, template: { metadata: { labels: { app: 'ingress-nginx' } }, spec: { nodeSelector: { 'node-role.kubernetes.io/ingress-nginx': '' }, containers: [{ name: 'controller', image: 'ghcr.io/cozystack/ingress-nginx-with-protobuf-exporter/controller:v1.11.6-cozystack.3' }] } } } }, 'application/apply-patch+yaml');
    await kube.req('PATCH', '/api/v1/namespaces/cozy-ingress-nginx/services/ingress-nginx-controller?fieldManager=e4-ingress&force=true', { apiVersion: 'v1', kind: 'Service', metadata: { name: 'ingress-nginx-controller', namespace: 'cozy-ingress-nginx' }, spec: { type: options.exposeMethod === 'LoadBalancer' ? 'LoadBalancer' : 'NodePort', selector: { app: 'ingress-nginx' }, ports: [{ name: 'http', port: 80, targetPort: 80, ...(options.exposeMethod === 'LoadBalancer' ? {} : { nodePort: 30000 }) }, { name: 'https', port: 443, targetPort: 443, ...(options.exposeMethod === 'LoadBalancer' ? {} : { nodePort: 30001 }) }] } }, 'application/apply-patch+yaml');
    const service = await kube.get('/api/v1/namespaces/cozy-ingress-nginx/services/ingress-nginx-controller');
    const address = options.exposeMethod === 'LoadBalancer' ? service.status?.loadBalancer?.ingress?.[0]?.ip : options.publication?.ip;
    const ready = (await kube.get('/apis/apps/v1/namespaces/cozy-ingress-nginx/daemonsets/ingress-nginx-controller')).status?.numberReady > 0;
    const ingresses = (await kube.get('/apis/networking.k8s.io/v1/ingresses')).items ?? [];
    const hosts: string[] = options.exposeMethod === 'LoadBalancer' ? ingresses.flatMap((i: Obj) => (i.spec.rules ?? []).map((r: Obj) => r.host).filter(Boolean)) : options.hosts ?? [];
    for (const host of address ? hosts : []) for (const port of [80, 443]) {
      const id = `tenant-cluster:${cluster}:${host}:${port}`;
      next.add(id);
      const ip = address;
      setName(host, ip);
      // TLS ends in the cluster's ingress-nginx (ssl-passthrough through the tenant ingress): the certificate of the
      // Ingress whose tls section names the host, or the controller's self-signed default ("Fake Certificate").
      // ingress-nginx serves the issued secret as soon as it exists, so the route reads it at each request too.
      const tls = port === 443 ? await servedTls(kube, ingresses, host) : undefined;
      const tlsOf = port === 443 ? async () => servedTls(kube, (await kube.get('/apis/networking.k8s.io/v1/ingresses')).items ?? [], host) : undefined;
      setRoute({ id, host, ip, port, priority: 10, tls, tlsOf, http: async (request) => options.publication && !options.publication.ready ? { status: 503, from: options.publication.from, body: '503 Service Temporarily Unavailable\n' } : ready ? serveIngress(kube, cluster, request) : { status: 503, from: `ingress-nginx ${cluster}`, body: '503 Service Temporarily Unavailable\n' } });
    }
  }
  if (!options.enabled) {
    await kube.del('/apis/apps/v1/namespaces/cozy-ingress-nginx/daemonsets/ingress-nginx-controller');
    await kube.del('/api/v1/namespaces/cozy-ingress-nginx/services/ingress-nginx-controller');
  }
  for (const id of previous) if (!next.has(id)) removeRoute(id);
  registered.set(cluster, next);
}
export function clearIngress(cluster: string): void { for (const id of registered.get(cluster) ?? []) removeRoute(id); registered.delete(cluster); }
