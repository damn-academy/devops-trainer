import { apiPath, type Kube, type Obj } from '../client';
import type { HttpRequest, HttpResponse } from './routes';

export type WebImageHandler = (pod: Obj, container: Obj, req: HttpRequest, kube: Kube) => Promise<HttpResponse>;
const images: { match: (image: string) => boolean; handle: WebImageHandler }[] = [];
/** Tenant clusters and VM extensions can register additional image implementations. */
export function registerWebImage(match: (image: string) => boolean, handle: WebImageHandler): void {
  images.push({ match, handle });
}
// nginx/html/index.html, nginx 1.28 distribution. This is the stock welcome page.
export const NGINX_WELCOME = `<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, the nginx web server is successfully installed and
working. Further configuration is required.</p>
<p>For online documentation and support please refer to
<a href="http://nginx.org/">nginx.org</a>.<br/>
Commercial support is available at
<a href="http://nginx.com/">nginx.com</a>.</p>
<p><em>Thank you for using nginx.</em></p>
</body>
</html>
`;

registerWebImage((image) => /(?:^|\/)nginx(?::|@|$)/.test(image), async (pod, container, req, kube) => {
  let body = NGINX_WELCOME;
  if (req.path.split('?')[0] !== '/' && req.path.split('?')[0] !== '/index.html') return nginxError(404, `pod ${pod.metadata.namespace}/${pod.metadata.name}`);
  for (const mount of container.volumeMounts ?? []) {
    if (!['/usr/share/nginx/html', '/usr/share/nginx/html/index.html'].includes(mount.mountPath)) continue;
    const volume = (pod.spec.volumes ?? []).find((v: Obj) => v.name === mount.name);
    if (!volume?.configMap) continue;
    const cm = await kube.getOr(apiPath('v1', 'configmaps', pod.metadata.namespace, volume.configMap.name));
    const key = mount.subPath ?? volume.configMap.items?.find((i: Obj) => i.path === 'index.html')?.key ?? 'index.html';
    if (cm?.data?.[key] !== undefined) body = cm.data[key];
  }
  return { status: 200, headers: { Server: 'nginx', 'Content-Type': 'text/html' }, body, from: `pod ${pod.metadata.namespace}/${pod.metadata.name}` };
});
// hashicorp/http-echo's -text flag, ealen/echo-server's JSON response are distinct.
registerWebImage((image) => /(?:^|\/)http-echo(?::|@|$)/.test(image), async (pod, c) => {
  const args: string[] = c.args ?? [];
  const inline = args.find((a) => a.startsWith('-text='));
  const index = args.indexOf('-text');
  const text = inline?.slice(6) ?? (index >= 0 ? args[index + 1] : undefined) ?? 'hello';
  return { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: text + '\n', from: `pod ${pod.metadata.namespace}/${pod.metadata.name}` };
});

// nginx src/http/ngx_http_special_response.c (404/503 stock response bodies).
export function nginxError(status: 404 | 503, from: string): HttpResponse {
  const reason = status === 404 ? 'Not Found' : 'Service Temporarily Unavailable';
  return { status, headers: { Server: 'nginx', 'Content-Type': 'text/html' }, body: `<html>\r\n<head><title>${status} ${reason}</title></head>\r\n<body>\r\n<center><h1>${status} ${reason}</h1></center>\r\n<hr><center>nginx</center>\r\n</body>\r\n</html>\r\n`, from };
}

/** Only ready pods selected by the Service are reachable; arbitrary images never become HTTP servers. */
export async function serviceResponse(kube: Kube, ns: string, service: string, req: HttpRequest, ingress?: string, servicePort?: string | number): Promise<HttpResponse> {
  const svc = await kube.getOr(apiPath('v1', 'services', ns, service));
  const error = () => nginxError(503, ingress ?? `service ${ns}/${service}`);
  const selector = svc?.spec?.selector;
  if (!selector || !Object.keys(selector).length) return error();
  const port = (svc.spec.ports ?? []).find((p: Obj) => servicePort === undefined || p.port === servicePort || p.name === servicePort);
  if (!port) return error();
  const pods: Obj[] = (await kube.get(apiPath('v1', 'pods', ns))).items ?? [];
  for (const pod of pods) {
    if (pod.metadata.deletionTimestamp || !Object.entries(selector).every(([k, v]) => pod.metadata.labels?.[k] === v)) continue;
    if (!(pod.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True')) continue;
    for (const c of pod.spec?.containers ?? []) {
      const image = images.find((i) => i.match(c.image ?? ''));
      if (!image) continue;
      if (typeof port.targetPort === 'string' && !(c.ports ?? []).some((p: Obj) => p.name === port.targetPort)) continue;
      const defaultPort = /http-echo/.test(c.image) ? 5678 : 80;
      const targetPort = port.targetPort ?? port.port;
      if (typeof targetPort === 'number' && targetPort !== defaultPort && !(c.ports ?? []).some((p: Obj) => p.containerPort === targetPort)) continue;
      return image.handle(pod, c, req, kube);
    }
  }
  return error();
}
