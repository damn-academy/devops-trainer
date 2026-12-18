// cert-manager in a tenant cluster (tenantk8s/certmanager.ts), the TLS of
// the tenant cluster's ingress routes and curl's --cacert: an Ingress with
// `cert-manager.io/cluster-issuer: academy-ca` gets a Certificate, the CA
// issuer signs it, and curl trusts the page only with the CA file; plain
// HTTP to that host is redirected with 308.

import { describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { CERT_MANAGER_NS, syncCertManager } from '../src/engine/cozystack-kw/tenantk8s/certmanager';
import { clearIngress, serveIngress, syncIngress } from '../src/engine/cozystack-kw/tenantk8s/ingress';
import { requestHttp } from '../src/engine/cozystack-kw/net/curl';
import { setRoute, removeRoute, setName } from '../src/engine/cozystack-kw/net/routes';
import { issuedCa } from '../src/engine/cozystack-kw/tenantk8s/certmanager';

/** A tiny API server: objects by path, lists by collection path (namespaced or across namespaces), merge patches. */
function memApi(): { kube: Kube; objects: Map<string, Obj> } {
  const objects = new Map<string, Obj>();
  let rv = 1;
  const plural = (p: string) => p.split('/').filter(Boolean);
  const kube = new Kube(async (path, init) => {
    const method = init?.method ?? 'GET';
    const p = path.split('?')[0];
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const status = (s: number) => new Response(JSON.stringify({ message: String(s) }), { status: s });
    if (method === 'GET') {
      if (objects.has(p)) return Response.json(objects.get(p));
      if (!/\/(certificates|issuers|clusterissuers|pods|secrets|ingresses|deployments|namespaces|customresourcedefinitions)$/.test(p)) return status(404);
      // A list: every object whose path is <collection>/<name> or, across namespaces, …/namespaces/<ns>/<plural>/<name>.
      const parts = plural(p);
      const items = [...objects.entries()].filter(([k]) => {
        const kp = plural(k);
        if (kp.length === parts.length + 1 && k.startsWith(`${p}/`)) return true;
        const i = kp.indexOf('namespaces');
        return i > 0 && [...kp.slice(0, i), ...kp.slice(i + 2, -1)].join('/') === parts.join('/');
      }).map(([, v]) => v);
      if (!items.length && /\/(cert-manager\.io)\//.test(p) && !objects.has('/crd/cert-manager')) return status(404);
      return Response.json({ items });
    }
    if (method === 'POST') {
      const name = body.metadata.name;
      const key = `${p}/${name}`;
      if (objects.has(key)) return status(409);
      if (body.kind === 'CustomResourceDefinition') objects.set('/crd/cert-manager', {});
      const o = { ...body, metadata: { ...body.metadata, uid: `uid-${rv}`, resourceVersion: String(++rv), generation: 1 } };
      objects.set(key, o);
      return Response.json(o);
    }
    if (method === 'PATCH') {
      const key = p.replace(/\/status$/, '');
      const cur = objects.get(key);
      if (!cur) return status(404);
      const merged = { ...cur, ...body, metadata: { ...cur.metadata, resourceVersion: String(++rv) }, spec: body.spec ? { ...cur.spec, ...body.spec } : cur.spec, status: body.status ? { ...cur.status, ...body.status } : cur.status };
      objects.set(key, merged);
      return Response.json(merged);
    }
    if (method === 'PUT') { objects.set(p, { ...body, metadata: { ...body.metadata, resourceVersion: String(++rv) } }); return Response.json(objects.get(p)); }
    if (method === 'DELETE') { objects.delete(p); return Response.json({}); }
    return status(405);
  });
  return { kube, objects };
}

const HOST = 'front.academy.192-168-100-201.sslip.io';
const CA = '-----BEGIN CERTIFICATE-----\nTRAINING CA\n-----END CERTIFICATE-----\n';

describe('cert-manager addon in a tenant cluster', () => {
  it('issues a certificate for an Ingress through a CA ClusterIssuer and serves it to curl --cacert only', async () => {
    const { kube, objects } = memApi();
    await syncCertManager(kube, true);
    expect(objects.has(`/apis/apps/v1/namespaces/${CERT_MANAGER_NS}/deployments/cert-manager`)).toBe(true);
    // The kubelet runs the controller pod.
    objects.set(`/api/v1/namespaces/${CERT_MANAGER_NS}/pods/cert-manager-abc`, { metadata: { name: 'cert-manager-abc', namespace: CERT_MANAGER_NS }, status: { phase: 'Running' } });
    objects.set(`/api/v1/namespaces/${CERT_MANAGER_NS}/secrets/academy-ca`, { metadata: { name: 'academy-ca', namespace: CERT_MANAGER_NS }, data: { 'tls.crt': btoa(CA), 'tls.key': btoa('key') } });
    objects.set('/apis/cert-manager.io/v1/clusterissuers/academy-ca', { apiVersion: 'cert-manager.io/v1', kind: 'ClusterIssuer', metadata: { name: 'academy-ca', generation: 1 }, spec: { ca: { secretName: 'academy-ca' } } });
    objects.set('/apis/networking.k8s.io/v1/namespaces/default/ingresses/web', { metadata: { name: 'web', namespace: 'default', uid: 'i1', annotations: { 'cert-manager.io/cluster-issuer': 'academy-ca' } }, spec: { ingressClassName: 'nginx', tls: [{ hosts: [HOST], secretName: 'front-tls' }], rules: [{ host: HOST, http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name: 'web', port: { number: 80 } } } }] } }] } });
    await syncCertManager(kube, true);
    await syncCertManager(kube, true);
    const issuer = objects.get('/apis/cert-manager.io/v1/clusterissuers/academy-ca')!;
    expect(issuer.status.conditions[0]).toMatchObject({ type: 'Ready', status: 'True', reason: 'KeyPairVerified' });
    const cert = objects.get('/apis/cert-manager.io/v1/namespaces/default/certificates/front-tls')!;
    expect(cert.spec).toMatchObject({ secretName: 'front-tls', dnsNames: [HOST], issuerRef: { name: 'academy-ca', kind: 'ClusterIssuer' } });
    expect(cert.status.conditions[0]).toMatchObject({ type: 'Ready', status: 'True', message: 'Certificate is up to date and has not expired' });
    expect(atob(objects.get('/api/v1/namespaces/default/secrets/front-tls')!.data['ca.crt'])).toBe(CA);
    expect(await issuedCa(kube, 'default', 'front-tls')).toBe(CA);

    // The route the tenant ingress registers for the host carries the CA (tenantk8s/ingress.ts syncIngress).
    setName(HOST, '192.168.100.201');
    setRoute({ id: 'test:front', host: HOST, ip: '192.168.100.201', port: 443, priority: 10, tls: { trusted: false, hosts: [HOST], ca: CA }, http: async () => ({ status: 200, body: 'ok', from: 'pod front/default/web-1' }) });
    try {
      await expect(requestHttp(`https://${HOST}/`)).rejects.toThrow('unable to get local issuer certificate');
      expect((await requestHttp(`https://${HOST}/`, { cacert: CA })).status).toBe(200);
      expect((await requestHttp(`https://${HOST}/`, { insecure: true })).status).toBe(200);
    } finally { removeRoute('test:front'); }
  });

  it('serves the certificate issued after the last ingress sync (curl right after the Certificate is Ready)', async () => {
    const { kube, objects } = memApi();
    await syncCertManager(kube, true);
    objects.set(`/api/v1/namespaces/${CERT_MANAGER_NS}/pods/cert-manager-abc`, { metadata: { name: 'cert-manager-abc', namespace: CERT_MANAGER_NS }, status: { phase: 'Running' } });
    objects.set(`/api/v1/namespaces/${CERT_MANAGER_NS}/secrets/academy-ca`, { metadata: { name: 'academy-ca', namespace: CERT_MANAGER_NS }, data: { 'tls.crt': btoa(CA), 'tls.key': btoa('key') } });
    objects.set('/apis/cert-manager.io/v1/clusterissuers/academy-ca', { apiVersion: 'cert-manager.io/v1', kind: 'ClusterIssuer', metadata: { name: 'academy-ca', generation: 1 }, spec: { ca: { secretName: 'academy-ca' } } });
    objects.set('/apis/apps/v1/namespaces/cozy-ingress-nginx/daemonsets/ingress-nginx-controller', { metadata: { name: 'ingress-nginx-controller', namespace: 'cozy-ingress-nginx' }, status: { numberReady: 1 } });
    objects.set('/api/v1/namespaces/cozy-ingress-nginx/services/ingress-nginx-controller', { metadata: { name: 'ingress-nginx-controller', namespace: 'cozy-ingress-nginx' }, spec: {} });
    objects.set('/apis/networking.k8s.io/v1/namespaces/default/ingresses/web', { metadata: { name: 'web', namespace: 'default', uid: 'i1', annotations: { 'cert-manager.io/cluster-issuer': 'academy-ca' } }, spec: { ingressClassName: 'nginx', tls: [{ hosts: [HOST], secretName: 'front-tls' }], rules: [{ host: HOST, http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name: 'web', port: { number: 80 } } } }] } }] } });
    // The ingress syncs before cert-manager has issued the certificate: the route starts on the default certificate.
    await syncIngress(kube, 'tenant-academy/kubernetes-race', { enabled: true, exposeMethod: 'Proxied', hosts: [HOST], publication: { ip: '192.168.100.201', ready: true, from: 'ingress-nginx tenant-root' } });
    try {
      await expect(requestHttp(`https://${HOST}/`)).rejects.toThrow('self-signed certificate');
      await syncCertManager(kube, true);
      await syncCertManager(kube, true);
      await expect(requestHttp(`https://${HOST}/`)).rejects.toThrow('unable to get local issuer certificate');
    } finally { clearIngress('tenant-academy/kubernetes-race'); }
  });

  it('keeps a certificate pending while its issuer is missing', async () => {
    const { kube, objects } = memApi();
    await syncCertManager(kube, true);
    objects.set(`/api/v1/namespaces/${CERT_MANAGER_NS}/pods/cert-manager-abc`, { metadata: { name: 'cert-manager-abc', namespace: CERT_MANAGER_NS }, status: { phase: 'Running' } });
    objects.set('/apis/cert-manager.io/v1/namespaces/default/certificates/front-tls', { metadata: { name: 'front-tls', namespace: 'default', generation: 1 }, spec: { secretName: 'front-tls', dnsNames: [HOST], issuerRef: { name: 'nope', kind: 'ClusterIssuer' } } });
    await syncCertManager(kube, true);
    const cert = objects.get('/apis/cert-manager.io/v1/namespaces/default/certificates/front-tls')!;
    expect(cert.status.conditions[0]).toMatchObject({ status: 'False', message: 'Referenced ClusterIssuer not found: clusterissuer.cert-manager.io "nope" not found' });
    expect(objects.has('/api/v1/namespaces/default/secrets/front-tls')).toBe(false);
  });

  it('redirects plain HTTP to HTTPS with 308 for a host in the Ingress tls section', async () => {
    const kube = new Kube(async (path) => Response.json(path.includes('ingresses') ? { items: [{ metadata: { namespace: 'default', annotations: {} }, spec: { tls: [{ hosts: [HOST], secretName: 'front-tls' }], rules: [{ host: HOST, http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name: 'web', port: { number: 80 } } } }] } }] } }] } : { items: [] }));
    const r = await serveIngress(kube, 'front', { method: 'GET', scheme: 'http', host: HOST, ip: '192.168.100.201', port: 80, path: '/', headers: {} });
    expect(r).toMatchObject({ status: 308, headers: { location: `https://${HOST}/` } });
  });
});
