// Module 5 of the course `deep` in the Kubernetes simulator: every task of
// the simulator sections (theory steps, trainer lessons, homework) is solved
// by its reference lines typed into a fresh cluster of its setup, and every
// task passes after its lines and not before.

import { describe, expect, it } from 'vitest';
import '../src/core/registry';
import { evaluateCheck } from '../src/core/check';
import type { Task, TerminalSetup } from '../src/core/types';
import { createSimMachine, stripAnsi } from '../src/engine/terminal/shell';
import * as M from '../src/blocks/deep/m05/practice/sim';
import { E_DNS, E_PORT, E_SELECTOR, M05_EXAM } from '../src/blocks/deep/m05/assess';

const DENY = 'apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata:\n  name: deny-all\n  namespace: pay\nspec:\n  podSelector: {}\n  policyTypes:\n  - Ingress\n';
const ALLOW_SHOP = 'apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata:\n  name: allow-shop\n  namespace: pay\nspec:\n  podSelector: {}\n  ingress:\n  - from:\n    - namespaceSelector:\n        matchLabels:\n          kubernetes.io/metadata.name: shop\n';
const HEADLESS = 'apiVersion: v1\nkind: Service\nmetadata:\n  name: web-pods\n  namespace: shop\nspec:\n  clusterIP: None\n  selector:\n    app: web\n  ports:\n  - port: 80\n';
const route = (ns: string, host: string) => `apiVersion: gateway.networking.k8s.io/v1\nkind: HTTPRoute\nmetadata:\n  name: ${ns}\n  namespace: ${ns}\nspec:\n  parentRefs:\n  - name: traefik-gateway\n    namespace: traefik\n  hostnames:\n  - ${host}\n  rules:\n  - backendRefs:\n    - name: web\n      port: 80\n`;
const file = (path: string, text: string) => `cat > ${path} <<'EOF'\n${text}EOF`;

/** Reference lines per task; `$(…)` is resolved by the shell of the simulator. */
export const SIM_SOLUTIONS: Record<string, { setup: TerminalSetup; tasks: Task[]; lines: Record<string, string[]> }> = {
  expose: {
    setup: M.S_EXPOSE,
    tasks: M.EXPOSE_TASKS,
    lines: {
      expose: ['kubectl expose deployment web --port=80', 'cluster ff 30s'],
      clusterip: ['kubectl get svc web', "kubectl exec client -- curl -s http://$(kubectl get svc web -o jsonpath='{.spec.clusterIP}')"],
      slices: ['kubectl get endpointslices -l kubernetes.io/service-name=web', 'kubectl scale deployment web --replicas=5', 'cluster ff 60s', 'kubectl get endpointslices -l kubernetes.io/service-name=web'],
    },
  },
  rules: {
    setup: M.S_RULES,
    tasks: M.RULE_TASKS,
    lines: {
      'services-rule': ['cluster iptables worker-1 | grep KUBE-SERVICES | grep "default/web cluster IP" > rule.txt'],
      probability: ['cluster iptables worker-1 | grep -- "-A KUBE-SVC-" | grep probability | head -1 > prob.txt', 'cat prob.txt'],
    },
  },
  types: {
    setup: M.S_TYPES,
    tasks: M.TYPES_TASKS,
    lines: {
      nodeport: [`kubectl patch svc web -p '{"spec":{"type":"NodePort"}}'`, "cluster curl -s http://192.168.56.12:$(kubectl get svc web -o jsonpath='{.spec.ports[0].nodePort}')"],
      lb: [`kubectl patch svc web -p '{"spec":{"type":"LoadBalancer"}}'`, 'cluster ff 10s', 'kubectl get svc web', "cluster curl -s http://$(kubectl get svc web -o jsonpath='{.status.loadBalancer.ingress[0].ip}')", 'kubectl describe svc web'],
    },
  },
  dns: {
    setup: M.S_DNS,
    tasks: M.DNS_TASKS,
    lines: {
      resolv: ['kubectl -n shop exec client -- cat /etc/resolv.conf'],
      short: ['kubectl -n shop exec client -- nslookup web'],
      cross: ['kubectl -n shop exec client -- curl -s http://api.prod'],
      headless: [file('headless.yaml', HEADLESS), 'kubectl apply -f headless.yaml', 'cluster ff 30s', 'kubectl -n shop exec client -- nslookup web-pods'],
    },
  },
  netpol: {
    setup: M.S_NETPOL,
    tasks: M.NETPOL_TASKS,
    lines: {
      open: ['kubectl -n dev exec client -- curl -s -m 3 http://pay.pay'],
      deny: [file('deny.yaml', DENY), 'kubectl apply -f deny.yaml'],
      'allow-shop': [file('allow-shop.yaml', ALLOW_SHOP), 'kubectl apply -f allow-shop.yaml'],
    },
  },
  gateway: {
    setup: M.S_GATEWAY,
    tasks: M.GATEWAY_TASKS,
    lines: {
      class: ['kubectl get gatewayclass'],
      gw: ['kubectl get gateway -A'],
      route: ['kubectl apply -f route.yaml', 'kubectl -n shop describe httproute shop', "sed -i 's/name: shop-web/name: web/' route.yaml", 'kubectl apply -f route.yaml', 'cluster ff 10s', 'cluster curl -s http://shop.example/'],
    },
  },
  ladder: {
    setup: M.S_LADDER,
    tasks: M.LADDER_TASKS,
    lines: {
      dns: ['kubectl -n kube-system scale deployment coredns --replicas=1', 'cluster ff 60s'],
      web: [`kubectl -n shop patch svc web -p '{"spec":{"ports":[{"port":80,"targetPort":80}]}}'`, 'cluster ff 10s'],
      pay: [`kubectl -n pay patch svc pay -p '{"spec":{"selector":{"app":"pay"}}}'`, file('allow-shop.yaml', ALLOW_SHOP), 'kubectl apply -f allow-shop.yaml', 'cluster ff 30s'],
    },
  },
  'two-sites': {
    setup: M.S_TWO_SITES,
    tasks: M.TWO_SITES_TASKS,
    lines: {
      shop: [file('shop.yaml', route('shop', 'shop.example')), 'kubectl apply -f shop.yaml', 'cluster ff 10s', 'cluster curl -s http://shop.example/'],
      blog: [file('blog.yaml', route('blog', 'blog.example')), 'kubectl apply -f blog.yaml', 'cluster ff 10s', 'cluster curl -s http://blog.example/'],
    },
  },
};

const examTask = (id: string): Task => (M05_EXAM.tasks.find((t) => t.id === id) as { task: Task }).task;
const exam = (id: string, setup: TerminalSetup, lines: string[]) => ({ setup, tasks: [examTask(id)], lines: { [examTask(id).id]: lines } });
Object.assign(SIM_SOLUTIONS, {
  'exam/svc-port': exam('svc-port', E_PORT, [`kubectl -n shop patch svc web -p '{"spec":{"ports":[{"port":80,"targetPort":80}]}}'`, 'cluster ff 10s']),
  'exam/svc-selector': exam('svc-selector', E_SELECTOR, [`kubectl -n shop patch svc web -p '{"spec":{"selector":{"app":"web"}}}'`, 'cluster ff 10s']),
  'exam/dns': exam('dns', E_DNS, ['kubectl -n kube-system scale deployment coredns --replicas=1', 'cluster ff 60s']),
  'exam/netpol': exam('netpol', M.S_NETPOL, [file('allow-shop.yaml', ALLOW_SHOP), 'kubectl apply -f allow-shop.yaml']),
  'exam/lb': exam('lb', M.S_TYPES, [`kubectl patch svc web -p '{"spec":{"type":"LoadBalancer"}}'`, 'cluster ff 10s']),
  'exam/headless': exam('headless', M.S_DNS, [file('headless.yaml', HEADLESS), 'kubectl apply -f headless.yaml']),
  'exam/sites': exam('sites', M.S_TWO_SITES, [file('blog.yaml', route('blog', 'blog.example')), 'kubectl apply -f blog.yaml', 'cluster ff 10s']),
});

const TRACE = !!process.env.M05_TRACE;

describe('module 5 in the simulator: reference solutions', () => {
  for (const [name, sol] of Object.entries(SIM_SOLUTIONS)) {
    it(name, async () => {
      const m = await createSimMachine(sol.setup);
      const start = await m.facts();
      for (const t of sol.tasks) expect(evaluateCheck(t.check, start, start).pass, `${name}/${t.id} passes before its lines`).toBe(false);
      for (const t of sol.tasks) {
        const lines = sol.lines[t.id];
        expect(lines, `${name}/${t.id} has a solution`).toBeTruthy();
        for (const l of lines) {
          const r = await m.exec(l);
          if (TRACE) console.log(`$ ${l}\n${stripAnsi(r.out)}`);
        }
        const res = evaluateCheck(t.check, await m.facts(), start);
        expect(res.pass, `${name}/${t.id}: ${res.say?.en ?? ''}`).toBe(true);
      }
    }, 60_000);
  }
});
