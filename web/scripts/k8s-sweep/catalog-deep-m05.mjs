// The sweep catalog of module 5 of the course deep (web/src/blocks/deep/m05):
// the simulator terminals of its theory lessons, its practice lessons, its
// homework labs and its exam. Same step format as catalog.mjs.

const file = (path, text) => `cat > ${path} <<'EOF'\n${text.endsWith('\n') ? text : `${text}\n`}EOF`;
const patchJson = (obj) => `'${JSON.stringify(obj)}'`;

const DENY = 'apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata:\n  name: deny-all\n  namespace: pay\nspec:\n  podSelector: {}\n  policyTypes:\n  - Ingress\n';
const ALLOW_SHOP = 'apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata:\n  name: allow-shop\n  namespace: pay\nspec:\n  podSelector: {}\n  ingress:\n  - from:\n    - namespaceSelector:\n        matchLabels:\n          kubernetes.io/metadata.name: shop\n';
const HEADLESS = 'apiVersion: v1\nkind: Service\nmetadata:\n  name: web-pods\n  namespace: shop\nspec:\n  clusterIP: None\n  selector:\n    app: web\n  ports:\n  - port: 80\n';
const route = (ns, host) => `apiVersion: gateway.networking.k8s.io/v1\nkind: HTTPRoute\nmetadata:\n  name: ${ns}\n  namespace: ${ns}\nspec:\n  parentRefs:\n  - name: traefik-gateway\n    namespace: traefik\n  hostnames:\n  - ${host}\n  rules:\n  - backendRefs:\n    - name: web\n      port: 80\n`;

const SIM = ['sim-addressing'];
const LB = ['cluster-cmd', 'addon:metallb'];
const GW = ['cluster-cmd', 'addon:metallb', 'addon:traefik'];
const NETPOL = ['netpol-enforcement', 'reach', 'dns'];
const SLICES = 'kubectl get endpointslices -l kubernetes.io/service-name=web';

const EXPOSE = [
  { task: 'expose', wrong: ['kubectl get deployment web'], do: ['kubectl expose deployment web --port=80'] },
  { task: 'clusterip', needs: SIM,
    wrong: ['kubectl get svc web'],
    do: ["kubectl exec client -- curl -s http://$(kubectl get svc web -o jsonpath='{.spec.clusterIP}')"] },
  { task: 'slices',
    wrong: [SLICES],
    do: ['kubectl scale deployment web --replicas=5'],
    look: SLICES },
];
const RULES = [
  { task: 'services-rule', needs: ['cluster-cmd'],
    wrong: ['kubectl get svc web'],
    do: ['ssh worker-1 sudo iptables-save | grep KUBE-SERVICES | grep "default/web cluster IP" > rule.txt'],
    simDo: ['cluster iptables worker-1 | grep KUBE-SERVICES | grep "default/web cluster IP" > rule.txt'] },
  { task: 'probability', needs: ['cluster-cmd'],
    wrong: ['kubectl get endpointslices'],
    do: ['ssh worker-1 sudo iptables-save | grep -- "-A KUBE-SVC-" | grep probability | head -1 > prob.txt'],
    simDo: ['cluster iptables worker-1 | grep -- "-A KUBE-SVC-" | grep probability | head -1 > prob.txt'] },
];
const NODE_PORT = "$(kubectl get svc web -o jsonpath='{.spec.ports[0].nodePort}')";
const TYPES = [
  { task: 'nodeport', needs: ['cluster-cmd', ...SIM],
    wrong: ['kubectl get svc web'],
    do: [`kubectl patch svc web -p ${patchJson({ spec: { type: 'NodePort' } })}`, `curl -s http://192.168.56.12:${NODE_PORT}`],
    simDo: [`kubectl patch svc web -p ${patchJson({ spec: { type: 'NodePort' } })}`, `cluster curl -s http://192.168.56.12:${NODE_PORT}`] },
  { task: 'lb', needs: LB,
    wrong: ['kubectl get svc web'],
    do: [`kubectl patch svc web -p ${patchJson({ spec: { type: 'LoadBalancer' } })}`],
    look: 'kubectl describe svc web' },
];
const DNS = [
  { task: 'resolv', needs: ['dns'], wrong: ['kubectl -n shop get pods'], do: ['kubectl -n shop exec client -- cat /etc/resolv.conf'] },
  { task: 'short', needs: ['dns', ...SIM], wrong: ['kubectl -n shop get svc'], do: ['kubectl -n shop exec client -- nslookup web'] },
  { task: 'cross', needs: ['dns', 'reach'], wrong: ['kubectl -n prod get svc'], do: ['kubectl -n shop exec client -- curl -s http://api.prod'] },
];
const HEADLESS_STEP = { task: 'headless', needs: ['dns', ...SIM],
  wrong: ['kubectl -n shop get svc web'],
  do: [file('headless.yaml', HEADLESS), 'kubectl apply -f headless.yaml'],
  look: 'kubectl -n shop exec client -- nslookup web-pods' };
const NETPOL_STEPS = [
  { task: 'open', needs: NETPOL, wrong: ['kubectl get networkpolicy -A'], do: ['kubectl -n dev exec client -- curl -s -m 3 http://pay.pay'] },
  { task: 'deny', needs: NETPOL, wrong: ['kubectl -n pay get pods'], do: [file('deny.yaml', DENY), 'kubectl apply -f deny.yaml'] },
  { task: 'allow-shop', needs: NETPOL, wrong: ['kubectl -n pay get networkpolicy'], do: [file('allow-shop.yaml', ALLOW_SHOP), 'kubectl apply -f allow-shop.yaml'] },
];
const GATEWAY = [
  { task: 'class', needs: GW, wrong: ['kubectl get pods -n traefik'], do: ['kubectl get gatewayclass'] },
  { task: 'gw', needs: [...GW, ...SIM], wrong: ['kubectl get gatewayclass'], do: ['kubectl get gateway -A'] },
  { task: 'route', needs: GW,
    // The colleague's route as is: accepted, but its backend does not exist.
    wrong: ['kubectl apply -f route.yaml'],
    do: ["sed -i 's/name: shop-web/name: web/' route.yaml", 'kubectl apply -f route.yaml'],
    look: 'cluster curl -s http://shop.example/' },
];
const LADDER = [
  { task: 'dns', needs: ['dns'], wrong: ['kubectl -n kube-system get pods'], do: ['kubectl -n kube-system scale deployment coredns --replicas=1'] },
  { task: 'web', needs: ['reach'], wrong: ['kubectl -n shop get svc,endpointslices'], do: [`kubectl -n shop patch svc web -p ${patchJson({ spec: { ports: [{ port: 80, targetPort: 80 }] } })}`] },
  { task: 'pay', needs: NETPOL,
    // The selector fixed, the namespace still closed.
    wrong: [`kubectl -n pay patch svc pay -p ${patchJson({ spec: { selector: { app: 'pay' } } })}`],
    do: [file('allow-shop.yaml', ALLOW_SHOP), 'kubectl apply -f allow-shop.yaml'] },
];
const SITES = [
  { task: 'shop', needs: GW, wrong: ['kubectl get gateway -A'], do: [file('shop.yaml', route('shop', 'shop.example')), 'kubectl apply -f shop.yaml'], look: 'cluster curl -s http://shop.example/' },
  { task: 'blog', needs: GW, wrong: ['kubectl -n blog get svc'], do: [file('blog.yaml', route('blog', 'blog.example')), 'kubectl apply -f blog.yaml'], look: 'cluster curl -s http://blog.example/' },
];

export const CATALOG_DEEP_M05 = {
  'deep.services/try-expose': EXPOSE,
  'deep.services/try-rules': RULES,
  'deep.services/try-types': TYPES,
  'deep.cluster-dns/try-dns': DNS,
  'deep.cluster-dns/try-headless': [HEADLESS_STEP],
  'deep.netpol/try-netpol': NETPOL_STEPS,
  'deep.gateway/try-gateway': GATEWAY,
  'deep.m05.practice-cluster/expose': EXPOSE,
  'deep.m05.practice-cluster/rules': RULES,
  'deep.m05.practice-cluster/types': TYPES,
  'deep.m05.practice-cluster/dns': [...DNS, HEADLESS_STEP],
  'deep.m05.practice-cluster/netpol': NETPOL_STEPS,
  'deep.m05.practice-cluster/gateway': GATEWAY,
  'deep.m05.lab-ladder/lab': LADDER,
  'deep.m05.lab-sites/lab': SITES,
  'deep.m05.exam/svc-port': [{ task: 'x-svc-port', needs: ['reach'], wrong: ['kubectl -n shop get svc web -o yaml'], do: [`kubectl -n shop patch svc web -p ${patchJson({ spec: { ports: [{ port: 80, targetPort: 80 }] } })}`] }],
  'deep.m05.exam/svc-selector': [{ task: 'x-svc-selector', needs: ['reach'], wrong: ['kubectl -n shop get endpointslices'], do: [`kubectl -n shop patch svc web -p ${patchJson({ spec: { selector: { app: 'web' } } })}`] }],
  'deep.m05.exam/dns': [{ task: 'x-dns', needs: ['dns'], wrong: ['kubectl -n kube-system get pods'], do: ['kubectl -n kube-system scale deployment coredns --replicas=1'] }],
  'deep.m05.exam/netpol': [{ task: 'x-netpol', needs: NETPOL,
    // A deny alone closes `pay` to the shop as well.
    wrong: [file('deny.yaml', DENY), 'kubectl apply -f deny.yaml'],
    do: [file('allow-shop.yaml', ALLOW_SHOP), 'kubectl apply -f allow-shop.yaml'] }],
  'deep.m05.exam/lb': [{ task: 'x-lb', needs: LB, wrong: [`kubectl patch svc web -p ${patchJson({ spec: { type: 'NodePort' } })}`], do: [`kubectl patch svc web -p ${patchJson({ spec: { type: 'LoadBalancer' } })}`] }],
  'deep.m05.exam/headless': [{ task: 'x-headless', needs: ['dns'], wrong: ['kubectl -n shop expose deployment web --name=web-pods --port=80'], do: ['kubectl -n shop delete svc web-pods', file('headless.yaml', HEADLESS), 'kubectl apply -f headless.yaml'] }],
  'deep.m05.exam/sites': [{ task: 'x-sites', needs: GW, wrong: ['kubectl -n blog get svc'], do: [file('blog.yaml', route('blog', 'blog.example')), 'kubectl apply -f blog.yaml'] }],
};
