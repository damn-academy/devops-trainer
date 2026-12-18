# Network model for C1

`controller.ts` reconciles MetalLB Service addresses, tenant ingress controllers,
Ingress routes and cert-manager Certificates. The pool is
`cozy-metallb/cozystack`, `192.168.100.100-192.168.100.250`; these addresses are
private to the tab. Existing assignments survive reconciliation and restore
because the Service status is authoritative. Deletion or changing the Service
type releases an address. The controller does not reserve addresses for
nonexistent Services. An unavailable or out-of-pool requested IP stays pending.

The host remains `example.org`, matching the published platform values.
`*.academy.example.org` resolves to the controller named by the namespace's
`namespace.cozystack.io/ingress` label. A tenant with ingress enabled owns
`<tenant>-ingress-controller`; other tenants inherit `root-ingress-controller`.
The root controller Deployment is materialized when a child tenant inherits it;
its Service and class exist from boot. This keeps the initial C0 platform
inventory unchanged. Classes are namespace names (`tenant-root`, `tenant-academy`), as in the 1.8 chart.
`--resolve` and sslip.io names can select an address without changing the platform
host. An unknown ingress host gives 404; an ingress backend without a Ready pod
with a known HTTP image gives 503. An ingress with TLS redirects HTTP to HTTPS
with 308 unless its `nginx.ingress.kubernetes.io/ssl-redirect` annotation is false. An address with no route times out; a known
address with no listener on the requested port refuses the connection.

The built-in web images are `nginx` (including a ConfigMap volume mounted at
`/usr/share/nginx/html` or its `index.html`) and `hashicorp/http-echo` (`-text`).
`registerWebImage` adds image handlers. Arbitrary images do not answer HTTP.
`setRoute` allows tenant clusters and VMs to add routes without this controller
removing them: only route IDs starting with `e2:` belong to this controller.
For an external Postgres Service the TCP route identifies its namespace and
Service; clients still have to check readiness and credentials.

Examples:

```
curl https://web.academy.example.org
curl -v -k -I https://192.168.100.100 -H 'Host: web.academy.example.org'
curl --resolve web.academy.example.org:443:192.168.100.100 https://web.academy.example.org
curl -s -o /dev/null -w '%{http_code}' http://web.academy.example.org
```

Ingress TLS entries produce Certificates and TLS Secrets. Certificate status
uses cert-manager 1.20.2's Ready reason/message. TLS is a simulation: it does not
contact ACME or encrypt bytes, and the Secret contains an explicitly public
self-signed fixture. The simulated client trusts Ready Certificates for their
specified hostnames; an unconfigured HTTPS ingress uses a self-signed default
and requires `-k`. The reduced CRD schemas retain arbitrary operator spec/status
fields and the original printer columns; they do not reproduce full validation.
The LB pool is fixed for the course; editing its object does not change the
allocator. These bounds should be explained in the environment description,
not presented as production cert-manager or MetalLB behavior.

`requestHttp` is shared by curl and load generators. `observeRequests` lets the
log emulator record access lines. `net` facts contain `services`, `ingresses`
and bounded `requests` (URL, status, responder, time, identity, optional error).
`services` and `ingress` are also exposed as top-level fact aliases. Request
history is persisted through `registerState('net')`; routes are rebuilt from
restored Kubernetes objects.
