import { apiPath, now, setCondition, type Kube, type Obj } from '../client';
import { registerEmulator, registerFacts } from '../ext';
import { NETWORK_CRDS } from './crds';
import { nginxError, serviceResponse } from './backends';
import { allRoutes, droppingIPs, removeName, removeRoute, setName, setRoute, type HttpResponse } from './routes';
import { TAB_CERTIFICATE, TAB_PRIVATE_KEY } from './tls';
import { CurlError, networkRequests } from './curl';

// The tab deliberately uses a private, non-routed pool. Shape: MetalLB v0.16.1
// IPAddressPool, pinned by Cozystack v1.8.0 packages/system/metallb.
export const POOL = { name: 'cozystack', namespace: 'cozy-metallb', first: 100, last: 250, prefix: '192.168.100.' };
const owner = (o: Obj, apiVersion: string, kind: string) => [{ apiVersion, kind, name: o.metadata.name, uid: o.metadata.uid, controller: true, blockOwnerDeletion: true }];
const items = async (k: Kube, path: string): Promise<Obj[]> => (await k.get(path)).items ?? [];

/** Stable allocation from status; an address is reusable as soon as a Service leaves the live LB set. */
export function allocateAddresses(services: Obj[]): Map<string, string> {
  const assigned = new Map<string, string>();
  const used = new Set<string>();
  const lbs = services.filter((s) => s.spec?.type === 'LoadBalancer' && !s.metadata.deletionTimestamp).sort((a, b) => `${a.metadata.namespace}/${a.metadata.name}`.localeCompare(`${b.metadata.namespace}/${b.metadata.name}`));
  const valid = (ip: string) => ip?.startsWith(POOL.prefix) && Number(ip.slice(POOL.prefix.length)) >= POOL.first && Number(ip.slice(POOL.prefix.length)) <= POOL.last;
  for (const svc of lbs) {
    const key = `${svc.metadata.namespace}/${svc.metadata.name}`;
    const ip = svc.status?.loadBalancer?.ingress?.[0]?.ip;
    const requested = svc.spec.loadBalancerIP ?? svc.metadata.annotations?.['metallb.io/loadBalancerIPs'];
    if ((!requested || requested === ip) && valid(ip) && !used.has(ip)) { assigned.set(key, ip); used.add(ip); }
  }
  for (const svc of lbs) {
    const key = `${svc.metadata.namespace}/${svc.metadata.name}`;
    if (assigned.has(key)) continue;
    const requested = svc.spec.loadBalancerIP ?? svc.metadata.annotations?.['metallb.io/loadBalancerIPs'];
    if (requested) {
      if (valid(requested) && !used.has(requested)) { assigned.set(key, requested); used.add(requested); }
      continue;
    }
    for (let i = POOL.first; i <= POOL.last; i++) {
      const ip = POOL.prefix + i;
      if (!used.has(ip)) { assigned.set(key, ip); used.add(ip); break; }
    }
  }
  return assigned;
}

export async function installNetwork(kube: Kube): Promise<void> {
  for (const crd of NETWORK_CRDS) await kube.ensure(apiPath('apiextensions.k8s.io/v1', 'customresourcedefinitions'), crd);
  await kube.ensure('/api/v1/namespaces', { apiVersion: 'v1', kind: 'Namespace', metadata: { name: POOL.namespace } });
  await kube.ensure(apiPath('metallb.io/v1beta1', 'ipaddresspools', POOL.namespace), {
    apiVersion: 'metallb.io/v1beta1', kind: 'IPAddressPool', metadata: { name: POOL.name, namespace: POOL.namespace },
    spec: { autoAssign: true, avoidBuggyIPs: false, addresses: [`${POOL.prefix}${POOL.first}-${POOL.prefix}${POOL.last}`] },
  });
}

async function ensureIngressController(kube: Kube, ns: string, workload: boolean): Promise<void> {
  // packages/extra/ingress/templates/nginx-ingress.yaml: fullnameOverride,
  // ingressClassResource and externalTrafficPolicy; upstream ingress-nginx Service suffix.
  const name = `${ns.replace(/^tenant-/, '')}-ingress-controller`;
  const annotations = { 'academy.cozystack.io/network-controller': 'true' };
  const labels = { 'app.kubernetes.io/name': 'ingress-nginx', 'app.kubernetes.io/component': 'controller', 'app.kubernetes.io/instance': 'ingress-nginx-system' };
  await kube.ensure(apiPath('networking.k8s.io/v1', 'ingressclasses'), {
    apiVersion: 'networking.k8s.io/v1', kind: 'IngressClass', metadata: { name: ns }, spec: { controller: `k8s.io/ingress-nginx-${ns}` },
  });
  await kube.ensure(apiPath('v1', 'services', ns), {
    apiVersion: 'v1', kind: 'Service', metadata: { name, namespace: ns, labels, annotations },
    spec: { type: 'LoadBalancer', externalTrafficPolicy: 'Local', selector: labels, ports: [{ name: 'http', port: 80, targetPort: 80 }, { name: 'https', port: 443, targetPort: 443 }] },
  });
  // Root workload materializes when a child tenant uses it. The initial C0
  // platform inventory already accounts for baseline platform reservations.
  if (!workload) return;
  // cozy-lib _resourcepresets.tpl t1.micro and _resources.tpl default ratios.
  await kube.ensure(apiPath('apps/v1', 'deployments', ns), {
    apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name, namespace: ns, labels, annotations },
    spec: { replicas: 2, selector: { matchLabels: labels }, template: { metadata: { labels: { ...labels, 'cozystack.io/service': 'ingress' } }, spec: { containers: [{ name: 'controller', image: 'ghcr.io/cozystack/ingress-nginx-with-protobuf-exporter/controller:v1.11.6-cozystack.3', ports: [{ containerPort: 80 }, { containerPort: 443 }], resources: { requests: { cpu: '50m', memory: '256Mi', 'ephemeral-storage': '53687091' }, limits: { cpu: '500m', memory: '256Mi', 'ephemeral-storage': '2Gi' } } }] } } },
  });
}

async function certificates(kube: Kube, ingresses: Obj[]): Promise<void> {
  for (const ingress of ingresses) {
    for (const tls of ingress.spec?.tls ?? []) {
      if (!tls.secretName) continue;
      const ns = ingress.metadata.namespace;
      // cert-manager ingress-shim: Certificate named after tls.secretName.
      await kube.ensure(apiPath('cert-manager.io/v1', 'certificates', ns), {
        apiVersion: 'cert-manager.io/v1', kind: 'Certificate', metadata: { name: tls.secretName, namespace: ns, ownerReferences: owner(ingress, 'networking.k8s.io/v1', 'Ingress') },
        spec: { secretName: tls.secretName, dnsNames: tls.hosts ?? [], issuerRef: { name: ingress.metadata.annotations?.['cert-manager.io/cluster-issuer'] ?? 'letsencrypt-prod', kind: 'ClusterIssuer' } },
      });
    }
  }
  for (const cert of await items(kube, apiPath('cert-manager.io/v1', 'certificates'))) {
    const ns = cert.metadata.namespace;
    if (!cert.spec?.secretName || cert.metadata.deletionTimestamp) continue;
    await kube.ensure(apiPath('v1', 'secrets', ns), {
      apiVersion: 'v1', kind: 'Secret', type: 'kubernetes.io/tls',
      metadata: { name: cert.spec.secretName, namespace: ns, ownerReferences: owner(cert, 'cert-manager.io/v1', 'Certificate'), annotations: { 'cert-manager.io/certificate-name': cert.metadata.name, 'cert-manager.io/issuer-name': cert.spec.issuerRef?.name ?? '' } },
      data: { 'tls.crt': btoa(TAB_CERTIFICATE), 'tls.key': btoa(TAB_PRIVATE_KEY) },
    });
    if (cert.status?.observedGeneration === cert.metadata.generation && cert.status?.conditions?.some((c: Obj) => c.type === 'Ready' && c.status === 'True')) continue;
    // cert-manager v1.20.2 pkg/controller/certificates/readiness/readiness_controller.go.
    const conditions = setCondition(cert.status?.conditions, { type: 'Ready', status: 'True', reason: 'Ready', message: 'Certificate is up to date and has not expired', observedGeneration: cert.metadata.generation });
    await kube.merge(apiPath('cert-manager.io/v1', 'certificates', ns, cert.metadata.name, 'status'), {
      status: { observedGeneration: cert.metadata.generation, conditions, notBefore: now(), notAfter: new Date(Date.now() + 90 * 86400000).toISOString(), renewalTime: new Date(Date.now() + 60 * 86400000).toISOString(), revision: cert.status?.revision ?? 1 },
    });
  }
}

async function ingressResponse(kube: Kube, ns: string, response: HttpResponse): Promise<HttpResponse> {
  const pods = await items(kube, `${apiPath('v1', 'pods', ns)}?labelSelector=${encodeURIComponent('app.kubernetes.io/name=ingress-nginx,app.kubernetes.io/component=controller')}`);
  const pod = pods.find((p) => !p.metadata.deletionTimestamp && (p.status?.conditions ?? []).some((c: Obj) => c.type === 'Ready' && c.status === 'True'));
  return pod ? { ...response, ingress: { ns, pod: pod.metadata.name } } : response;
}

/** Reconciliation owns only the platform API; exported for deterministic tests.
 * Secondary engines register their own IDs with setRoute instead. */
export async function reconcileNetwork(kube: Kube): Promise<void> {
  const namespaces = await items(kube, '/api/v1/namespaces');
  const ingresses = await items(kube, apiPath('networking.k8s.io/v1', 'ingresses'));
  const controllers = new Set<string>();
  for (const n of namespaces) {
    if (n.metadata.deletionTimestamp) continue;
    const ingress = n.metadata.labels?.['namespace.cozystack.io/ingress'];
    if (ingress) controllers.add(ingress);
    if (n.metadata.name === 'tenant-root') controllers.add('tenant-root');
  }
  for (const ns of controllers) if (namespaces.some((n) => n.metadata.name === ns && !n.metadata.deletionTimestamp)) await ensureIngressController(kube, ns, ns !== 'tenant-root' || namespaces.some((n) => n.metadata.name !== 'tenant-root' && n.metadata.labels?.['namespace.cozystack.io/ingress'] === ns) || ingresses.some((i) => (i.spec?.ingressClassName ?? i.metadata.annotations?.['kubernetes.io/ingress.class'] ?? 'tenant-root') === ns));
  const services = await items(kube, '/api/v1/services');
  for (const svc of services) {
    if (svc.metadata.annotations?.['academy.cozystack.io/network-controller'] === 'true' && !controllers.has(svc.metadata.namespace)) {
      await kube.del(apiPath('v1', 'services', svc.metadata.namespace, svc.metadata.name));
      await kube.del(apiPath('apps/v1', 'deployments', svc.metadata.namespace, svc.metadata.name));
      await kube.del(apiPath('networking.k8s.io/v1', 'ingressclasses', undefined, svc.metadata.namespace));
    }
  }
  const allocations = allocateAddresses(services.filter((s) => s.metadata.annotations?.['academy.cozystack.io/network-controller'] !== 'true' || controllers.has(s.metadata.namespace)));
  const liveRoutes = new Set<string>();
  const liveNames = new Set<string>();
  const register = (route: Parameters<typeof setRoute>[0]) => { setRoute(route); liveRoutes.add(route.id); };
  const name = (host: string, ip: string) => { setName(host, ip); liveNames.add(host); };
  // Rebuilt every pass, so an address a machine gave up does not drop another Service's packets.
  const dropping = new Set<string>();
  for (const svc of services) {
    const ns = svc.metadata.namespace;
    if (svc.metadata.deletionTimestamp || (svc.metadata.annotations?.['academy.cozystack.io/network-controller'] === 'true' && !controllers.has(ns))) continue;
    const key = `${ns}/${svc.metadata.name}`;
    const ip = allocations.get(key);
    const oldIP = svc.status?.loadBalancer?.ingress?.[0]?.ip;
    // Withdraw listeners before publishing address release; API consumers can
    // observe the status write before the remaining reconciliation completes.
    if (oldIP && ip !== oldIP) for (const route of allRoutes()) {
      if (route.id.startsWith(`e2:service:${key}:`)) removeRoute(route.id);
    }
    if (ip !== oldIP && (ip || oldIP)) await kube.merge(apiPath('v1', 'services', ns, svc.metadata.name, 'status'), { status: { loadBalancer: ip ? { ingress: [{ ip, ipMode: 'VIP' }] } : { ingress: null } } });
    if (!ip) continue;
    for (const p of svc.spec?.ports ?? []) {
      if (p.protocol && p.protocol !== 'TCP') continue;
      const id = `e2:service:${key}:${p.port}`;
      if (svc.spec.selector?.['app.kubernetes.io/name'] === 'ingress-nginx') {
        register({ id, ip, port: p.port, tls: { trusted: false }, http: async () => ingressResponse(kube, ns, nginxError(404, `ingress-nginx ${ns}`)) });
      } else if (svc.spec.selector?.['app.kubernetes.io/name'] === 'vm-instance') {
        // E5: vm/runtime.ts routes this address to the port the v86 guest listens on.
        if (svc.metadata.annotations?.['networking.cozystack.io/wholeIP'] === 'false') dropping.add(ip);
        continue;
      } else if (svc.spec.selector?.['cnpg.io/cluster']) {
        register({ id, ip, port: p.port, tcp: { protocol: 'postgres', ns, service: svc.metadata.name } });
      } else {
        register({ id, ip, port: p.port, http: async (req) => {
          const response = await serviceResponse(kube, ns, svc.metadata.name, req, undefined, p.port);
          if (response.status === 503) throw new CurlError(7, `Failed to connect to ${req.host} port ${p.port}: Connection refused`);
          return response;
        } });
      }
    }
  }
  droppingIPs.clear();
  for (const x of dropping) droppingIPs.add(x);
  for (const n of namespaces) {
    const controller = n.metadata.labels?.['namespace.cozystack.io/ingress'] ?? (n.metadata.name === 'tenant-root' ? 'tenant-root' : undefined);
    const host = n.metadata.labels?.['namespace.cozystack.io/host'] ?? (n.metadata.name === 'tenant-root' ? 'example.org' : undefined);
    if (controller && host) {
      const ip = allocations.get(`${controller}/${controller.replace(/^tenant-/, '')}-ingress-controller`);
      if (ip) name(`*.${host}`, ip);
    }
  }
  await certificates(kube, ingresses);
  const certs = await items(kube, apiPath('cert-manager.io/v1', 'certificates'));
  for (const ingress of ingresses) {
    if (ingress.metadata.deletionTimestamp) continue;
    const ns = ingress.metadata.namespace;
    const n = namespaces.find((n) => n.metadata.name === ns);
    const controller = ingress.spec?.ingressClassName ?? ingress.metadata.annotations?.['kubernetes.io/ingress.class'] ?? n?.metadata.labels?.['namespace.cozystack.io/ingress'] ?? 'tenant-root';
    if (!controllers.has(controller)) continue;
    const ip = allocations.get(`${controller}/${controller.replace(/^tenant-/, '')}-ingress-controller`);
    if (!ip) continue;
    if (ingress.status?.loadBalancer?.ingress?.[0]?.ip !== ip) await kube.merge(apiPath('networking.k8s.io/v1', 'ingresses', ns, ingress.metadata.name, 'status'), { status: { loadBalancer: { ingress: [{ ip }] } } });
    for (const rule of ingress.spec?.rules ?? []) {
      if (!rule.host) continue;
      name(rule.host, ip);
      const tls = (ingress.spec?.tls ?? []).find((entry: Obj) => (entry.hosts ?? []).includes(rule.host));
      const cert = tls && certs.find((c) => c.metadata.namespace === ns && c.spec?.secretName === tls.secretName);
      const trusted = !!cert?.status?.conditions?.some((c: Obj) => c.type === 'Ready' && c.status === 'True');
      for (const port of [80, 443]) register({
        id: `e2:ingress:${ns}/${ingress.metadata.name}:${rule.host}:${port}`, host: rule.host, ip, port, tls: { trusted, hosts: tls?.hosts },
        http: async (req) => {
          // ingress-nginx controller/config/config.go: SSLRedirect=true,
          // HTTPRedirectCode=308; nginx's permanent redirect response body.
          const annotations = ingress.metadata.annotations ?? {};
          if (req.scheme === 'http' && ((tls && annotations['nginx.ingress.kubernetes.io/ssl-redirect'] !== 'false') || annotations['nginx.ingress.kubernetes.io/force-ssl-redirect'] === 'true')) {
            return ingressResponse(kube, controller, { status: 308, headers: { Server: 'nginx', Location: `https://${req.host}${req.path}`, 'Content-Type': 'text/html' }, body: '<html>\r\n<head><title>308 Permanent Redirect</title></head>\r\n<body>\r\n<center><h1>308 Permanent Redirect</h1></center>\r\n<hr><center>nginx</center>\r\n</body>\r\n</html>\r\n', from: `ingress-nginx ${controller}` });
          }
          const paths: Obj[] = [...(rule.http?.paths ?? [])].sort((a, b) => (b.path ?? '/').length - (a.path ?? '/').length);
          const urlPath = req.path.split('?')[0];
          const path = paths.find((p) => p.pathType === 'Exact' ? urlPath === p.path : urlPath === (p.path ?? '/') || urlPath.startsWith((p.path ?? '/').replace(/\/$/, '') + '/'));
          const backend = path?.backend?.service ?? ingress.spec.defaultBackend?.service;
          if (!backend) return ingressResponse(kube, controller, nginxError(404, `ingress-nginx ${controller}`));
          return ingressResponse(kube, controller, await serviceResponse(kube, ns, backend.name, req, `ingress-nginx ${controller}`, backend.port?.number ?? backend.port?.name));
        },
      });
    }
  }
  for (const route of allRoutes()) if (route.id.startsWith('e2:') && !liveRoutes.has(route.id)) removeRoute(route.id);
  for (const host of previousNames) if (!liveNames.has(host)) removeName(host);
  previousNames = liveNames;
}
let previousNames = new Set<string>();

registerEmulator('network', ({ client, log, stepMs }) => {
  let stopped = false;
  let busy = false;
  let installed = false;
  const tick = async () => {
    if (stopped || busy) return;
    busy = true;
    try {
      if (!installed) { await installNetwork(client); installed = true; }
      await reconcileNetwork(client);
    } catch (e) { log(`network: ${String(e)}`); }
    finally { busy = false; }
  };
  const timer = setInterval(() => void tick(), stepMs ?? 2000);
  void tick();
  return { name: 'network', stop: () => { stopped = true; clearInterval(timer); for (const r of allRoutes()) if (r.id.startsWith('e2:')) removeRoute(r.id); for (const h of previousNames) removeName(h); previousNames.clear(); } };
});

registerFacts('net', async (tab) => {
  const services = (await items(tab.client, '/api/v1/services')).map((s) => ({ ns: s.metadata.namespace, name: s.metadata.name, type: s.spec.type, addresses: (s.status?.loadBalancer?.ingress ?? []).map((i: Obj) => i.ip ?? i.hostname) }));
  const ingresses = (await items(tab.client, apiPath('networking.k8s.io/v1', 'ingresses'))).map((i) => ({ ns: i.metadata.namespace, name: i.metadata.name, hosts: (i.spec?.rules ?? []).map((r: Obj) => r.host), class: i.spec?.ingressClassName ?? i.metadata.annotations?.['kubernetes.io/ingress.class'] ?? '' }));
  return { net: { services, ingresses, requests: [...networkRequests] }, services, ingress: ingresses };
});
