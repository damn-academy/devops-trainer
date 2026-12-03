// Module 5 in the Kubernetes simulator (kube-lite): Services, EndpointSlice
// and kube-proxy, CoreDNS, NetworkPolicy and the Gateway API. A three-node
// k3s-like cluster (cp-1, worker-1, worker-2 at 192.168.56.11–13; pods
// 10.42.0.0/16, ClusterIPs 10.43.0.0/16, CoreDNS at 10.43.0.10). Every
// terminal section is a fresh cluster, so each one carries its own setup.
// The same task lists serve the steps of the theory lessons and the trainer.

import { bi } from '../../../../core/i18n';
import type { Facts, Task, TerminalSection, TerminalSetup } from '../../../../core/types';
import type { K8sFacts } from '../../../../engine/kube-lite/facts';
import { CLIENT_POD, client, deploy, labelled, ns, svc } from '../../../kubernetes/setups';

type Obj = Record<string, any>;
const k8s = (f: Facts) => f.k8s as K8sFacts;
const service = (f: Facts, n: string, name: string) => k8s(f).services.find((s) => s.ns === n && s.name === name);
const object = (f: Facts, kind: string, n: string | undefined, name: string): Obj | undefined => k8s(f).objects.find((o) => o.kind === kind && o.metadata?.name === name && (n === undefined || o.metadata?.namespace === n));
const reach = (f: Facts, from: string, to: string) => k8s(f).reach?.find((r) => r.from === from && r.to === to)?.status ?? 0;
const pols = (f: Facts, n: string) => k8s(f).objects.filter((o) => o.kind === 'NetworkPolicy' && o.metadata?.namespace === n);
const empty = (sel?: Obj) => !sel || (!Object.keys(sel.matchLabels ?? {}).length && !(sel.matchExpressions ?? []).length);
const types = (p: Obj): string[] => p.spec?.policyTypes ?? ['Ingress', ...(p.spec?.egress ? ['Egress'] : [])];
const denyIngress = (f: Facts, n: string) => pols(f, n).some((p) => empty(p.spec?.podSelector) && types(p).includes('Ingress') && !(p.spec?.ingress ?? []).length);
const cond = (o: Obj | undefined, type: string) => (o?.status?.conditions ?? []).find((c: Obj) => c.type === type)?.status as string | undefined;
const routeCond = (o: Obj | undefined, type: string) => ((o?.status?.parents ?? [])[0]?.conditions ?? []).find((c: Obj) => c.type === type)?.status as string | undefined;
const outs = (f: Facts): string[] => ((f.term?.main ?? []) as { out: string }[]).map((r) => r.out ?? '');
const anyOut = (f: Facts, re: RegExp) => outs(f).some((o) => re.test(o));

const term = (id: string, setup: TerminalSetup, intro: { ru: string; en: string }, tasks: Task[], step: 'try' | 'practice' = 'try'): TerminalSection => ({ id, kind: 'terminal', step, machine: 'sim', setup, intro: bi(intro.ru, intro.en), tasks });

// ── setups ───────────────────────────────────────────────────────────────

const WEB = deploy('web', 'default', 3, 'trainer/web:1.0', { app: 'web' });
const WEB_SVC = svc('web', 'default', { app: 'web' });

/** Deployment web on three pods and the pod client; no Service yet. */
export const S_EXPOSE: TerminalSetup = { hostname: 'laptop', ext: { k8s: { manifests: [WEB, CLIENT_POD] } } };
/** The same with Service web in place. */
export const S_RULES: TerminalSetup = { hostname: 'laptop', ext: { k8s: { manifests: [WEB, WEB_SVC, CLIENT_POD] } } };
/** Service web of type ClusterIP and MetalLB with the office pool 192.168.56.240–250. */
export const S_TYPES: TerminalSetup = { hostname: 'laptop', ext: { k8s: { addons: ['metallb'], manifests: [WEB, WEB_SVC] } } };
/** shop: web (2 pods) and client; prod: api. */
export const S_DNS: TerminalSetup = {
  hostname: 'laptop',
  ext: { k8s: { manifests: [ns('shop'), ns('prod'), deploy('web', 'shop', 2, 'trainer/web:1.0', { app: 'web' }), svc('web', 'shop', { app: 'web' }), deploy('api', 'prod', 1, 'trainer/web:1.0', { app: 'api' }), svc('api', 'prod', { app: 'api' }), client('shop')] } },
};
/** pay (pay on two pods), dev (web), and a client labelled role=frontend in shop, dev and pay; nothing restricted. */
export const S_NETPOL: TerminalSetup = {
  hostname: 'laptop',
  ext: {
    k8s: {
      manifests: [ns('shop'), ns('pay'), ns('dev'), deploy('pay', 'pay', 2, 'trainer/web:1.0', { app: 'pay' }), svc('pay', 'pay', { app: 'pay' }), deploy('web', 'dev', 1, 'trainer/web:1.0', { app: 'web' }), svc('web', 'dev', { app: 'web' }), labelled('shop', { role: 'frontend' }), labelled('dev', { role: 'frontend' }), labelled('pay', { role: 'frontend' })],
    },
  },
};

const ROUTE = `apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: shop
  namespace: shop
spec:
  parentRefs:
  - name: traefik-gateway
    namespace: traefik
  hostnames:
  - shop.example
  rules:
  - backendRefs:
    - name: shop-web
      port: 80
`;
/** MetalLB and Traefik with its GatewayClass and Gateway; shop runs web behind Service web; route.yaml names a Service that does not exist. */
export const S_GATEWAY: TerminalSetup = {
  hostname: 'laptop',
  files: [{ path: '~/route.yaml', content: ROUTE }],
  ext: { k8s: { addons: ['metallb', 'traefik'], manifests: [ns('shop'), deploy('web', 'shop', 2, 'trainer/web:1.0', { app: 'web' }), svc('web', 'shop', { app: 'web' })] } },
};

// ── lesson «Service, EndpointSlice и kube-proxy в кластере» ─────────────

export const EXPOSE_TASKS: Task[] = [
  {
    id: 'expose',
    prompt: bi('Дайте трём подам Deployment `web` один постоянный адрес: создайте для него Service `web` на порту 80.', 'Give the three pods of Deployment `web` one permanent address: create a Service `web` on port 80 for it.'),
    check: { when: (f) => (service(f, 'default', 'web')?.endpoints ?? 0) >= 3 },
    chips: 'kubectl expose deployment web --port=80',
    concepts: ['deep.service'],
  },
  {
    id: 'clusterip',
    prompt: bi('Узнайте ClusterIP сервиса `web` и обратитесь по нему из пода `client`. Ответит один из трёх подов.', 'Find the ClusterIP of Service `web` and reach it from pod `client`. One of the three pods will answer.'),
    check: { when: (f) => !!service(f, 'default', 'web') && anyOut(f, /Hello from web-\S+ \(10\.42\.\d+\.\d+\)/) },
    chips: 'kubectl get svc web',
    hints: { H2: bi('`kubectl exec client -- curl -s http://<ClusterIP>`', '`kubectl exec client -- curl -s http://<ClusterIP>`') },
  },
  {
    id: 'slices',
    prompt: bi('Посмотрите список адресов, который ведёт контроллер для сервиса `web`, затем увеличьте Deployment до пяти подов и убедитесь, что адресов в списке стало пять.', 'Look at the list of addresses the controller keeps for Service `web`, then scale the Deployment to five pods and make sure the list now has five addresses.'),
    check: { when: (f) => (service(f, 'default', 'web')?.endpoints ?? 0) === 5 && anyOut(f, /web-\w+\s+IPv4\s+80\s+.*\+ 2 more/) },
    chips: 'kubectl get endpointslices -l kubernetes.io/service-name=web',
    concepts: ['deep.endpointslice'],
    hints: { H2: bi('`kubectl scale deployment web --replicas=5`, затем снова `kubectl get endpointslices -l kubernetes.io/service-name=web`.', '`kubectl scale deployment web --replicas=5`, then `kubectl get endpointslices -l kubernetes.io/service-name=web` again.') },
  },
];

export const RULE_TASKS: Task[] = [
  {
    id: 'services-rule',
    prompt: bi(
      'Таблицу `nat` узла `worker-1` печатает команда `cluster iptables worker-1`. Найдите в ней правило, которое ловит пакеты на ClusterIP сервиса `web`, и сохраните его строку в файл `~/rule.txt`.',
      'The command `cluster iptables worker-1` prints the `nat` table of node `worker-1`. Find the rule that catches packets to the ClusterIP of Service `web` and save its line to `~/rule.txt`.',
    ),
    check: { when: "files['/home/learner/rule.txt'].text~'-A KUBE-SERVICES' && files['/home/learner/rule.txt'].text~'default/web cluster IP'" },
    chips: 'cluster iptables worker-1 | grep "default/web cluster IP"',
    concepts: ['deep.kube-proxy'],
    hints: { H2: bi('`cluster iptables worker-1 | grep KUBE-SERVICES | grep "default/web cluster IP" > rule.txt`', '`cluster iptables worker-1 | grep KUBE-SERVICES | grep "default/web cluster IP" > rule.txt`') },
  },
  {
    id: 'probability',
    prompt: bi(
      'Найдите цепочку `KUBE-SVC-…`, в которую ведёт это правило, и посмотрите вероятности её правил. Сохраните в файл `~/prob.txt` строку, которая отправляет пакет первому поду.',
      'Find the chain `KUBE-SVC-…` this rule leads to, and look at the probabilities of its rules. Save to `~/prob.txt` the line that sends a packet to the first pod.',
    ),
    check: { when: "files['/home/learner/prob.txt'].text~'--probability 0.33333' && files['/home/learner/prob.txt'].text~'KUBE-SEP-'" },
    chips: 'cluster iptables worker-1 | grep KUBE-SVC-',
    hints: { H2: bi('`cluster iptables worker-1 | grep -- "-A KUBE-SVC-" | grep probability | head -1 > prob.txt`', '`cluster iptables worker-1 | grep -- "-A KUBE-SVC-" | grep probability | head -1 > prob.txt`') },
  },
];

export const TYPES_TASKS: Task[] = [
  {
    id: 'nodeport',
    prompt: bi(
      'Сделайте сервис `web` доступным из сети офиса через порт узла: смените его тип на NodePort, узнайте выданный порт и обратитесь к узлу `worker-1` (192.168.56.12) командой `cluster curl`.',
      'Make Service `web` reachable from the office network through a node port: change its type to NodePort, find the port it got and reach node `worker-1` (192.168.56.12) with `cluster curl`.',
    ),
    check: { when: (f) => ['NodePort', 'LoadBalancer'].includes(service(f, 'default', 'web')?.type ?? '') && anyOut(f, /Hello from web-/) },
    chips: `kubectl patch svc web -p '{"spec":{"type":"NodePort"}}'`,
    concepts: ['deep.nodeport'],
    hints: { H2: bi('Порт виден в колонке PORT(S) команды `kubectl get svc web` после двоеточия: `cluster curl http://192.168.56.12:<порт>`.', 'The port shows in the PORT(S) column of `kubectl get svc web` after the colon: `cluster curl http://192.168.56.12:<port>`.') },
  },
  {
    id: 'lb',
    prompt: bi(
      'Теперь попросите для сервиса внешний адрес: смените тип на LoadBalancer, дождитесь адреса в колонке `EXTERNAL-IP` и обратитесь по нему командой `cluster curl`. Посмотрите в событиях сервиса, кто выдал адрес.',
      'Now ask for an external address for the Service: change the type to LoadBalancer, wait for the address in the column `EXTERNAL-IP` and reach it with `cluster curl`. Look in the Service’s events to see who gave the address.',
    ),
    check: { when: (f) => !!object(f, 'Service', 'default', 'web')?.status?.loadBalancer?.ingress?.[0]?.ip && anyOut(f, /Hello from web-/) && anyOut(f, /IPAllocated/) },
    chips: `kubectl patch svc web -p '{"spec":{"type":"LoadBalancer"}}'`,
    concepts: ['deep.loadbalancer', 'deep.metallb'],
    hints: { H2: bi('`kubectl get svc web`, затем `cluster curl http://<EXTERNAL-IP>` и `kubectl describe svc web`.', '`kubectl get svc web`, then `cluster curl http://<EXTERNAL-IP>` and `kubectl describe svc web`.') },
  },
];

// ── lesson «Имена в кластере: CoreDNS» ───────────────────────────────────

export const DNS_TASKS: Task[] = [
  {
    id: 'resolv',
    prompt: bi(
      'Посмотрите файл `/etc/resolv.conf` в поде `client` из пространства имён `shop`: какой сервер DNS он спрашивает, какие суффиксы дописывает к коротким именам и чему равен `ndots`?',
      'Look at the file `/etc/resolv.conf` in pod `client` of namespace `shop`: which DNS server does it ask, which suffixes does it append to short names, and what is `ndots`?',
    ),
    check: { when: (f) => anyOut(f, /search shop\.svc\.cluster\.local svc\.cluster\.local cluster\.local/) && anyOut(f, /ndots:5/) },
    chips: 'kubectl -n shop exec client -- cat /etc/resolv.conf',
    concepts: ['deep.coredns'],
  },
  {
    id: 'short',
    prompt: bi('Спросите DNS о коротком имени `web` из того же пода и посмотрите, в какое полное имя и какой адрес оно превратилось.', 'Ask DNS about the short name `web` from the same pod and see which full name and which address it turned into.'),
    check: { when: (f) => anyOut(f, /web\.shop\.svc\.cluster\.local/) && anyOut(f, /10\.43\.\d+\.\d+/) },
    chips: 'kubectl -n shop exec client -- nslookup web',
    concepts: ['deep.service-name'],
  },
  {
    id: 'cross',
    prompt: bi('Из того же пода обратитесь к сервису `api`, который работает в пространстве имён `prod`, по самому короткому имени, которое для этого подходит.', 'From the same pod reach the Service `api`, which runs in namespace `prod`, by the shortest name that works for it.'),
    check: { when: (f) => reach(f, 'shop/client', 'api.prod') === 200 && anyOut(f, /Hello from api-/) },
    chips: 'kubectl -n shop exec client -- curl -s http://api.prod',
    hints: { H1: bi('Имя `api` резолвер дополнит суффиксом `shop.svc.cluster.local`, и такого сервиса нет. Добавьте к имени пространство имён.', 'The resolver completes the name `api` with the suffix `shop.svc.cluster.local`, and there is no such Service. Add the namespace to the name.') },
  },
  {
    id: 'headless',
    prompt: bi(
      'Создайте в `shop` headless-сервис `web-pods` с тем же селектором `app: web`, но с `clusterIP: None`, и спросите DNS о его имени. Сколько адресов вернулось и чьи они?',
      'Create in `shop` a headless Service `web-pods` with the same selector `app: web` but with `clusterIP: None`, and ask DNS about its name. How many addresses came back, and whose are they?',
    ),
    check: { when: (f) => object(f, 'Service', 'shop', 'web-pods')?.spec?.clusterIP === 'None' && outs(f).some((o) => /web-pods/.test(o) && (o.match(/10\.42\.\d+\.\d+/g) ?? []).length >= 2) },
    chips: 'kubectl -n shop create service clusterip web-pods --clusterip=None --tcp=80:80',
    concepts: ['deep.headless'],
    hints: {
      H1: bi('`kubectl create service clusterip` с флагом `--clusterip=None` создаёт сервис с селектором `app: web-pods`; проще написать манифест с селектором `app: web`.', '`kubectl create service clusterip` with `--clusterip=None` creates a Service with the selector `app: web-pods`; it is easier to write a manifest with the selector `app: web`.'),
      H2: bi('Манифест: `kind: Service`, `metadata: {name: web-pods, namespace: shop}`, `spec: {clusterIP: None, selector: {app: web}, ports: [{port: 80}]}`; затем `kubectl -n shop exec client -- nslookup web-pods`.', 'The manifest: `kind: Service`, `metadata: {name: web-pods, namespace: shop}`, `spec: {clusterIP: None, selector: {app: web}, ports: [{port: 80}]}`; then `kubectl -n shop exec client -- nslookup web-pods`.'),
    },
  },
];

// ── lesson «NetworkPolicy» ──────────────────────────────────────────────

export const NETPOL_TASKS: Task[] = [
  {
    id: 'open',
    prompt: bi('Убедитесь, что сейчас сеть открыта: из пода `client` в пространстве имён `dev` обратитесь к сервису `pay` в пространстве имён `pay` и получите ответ.', 'Make sure the network is open now: from pod `client` in namespace `dev`, reach Service `pay` in namespace `pay` and get an answer.'),
    check: { when: (f) => anyOut(f, /Hello from pay-/) && reach(f, 'dev/client', 'pay.pay') === 200 },
    chips: 'kubectl -n dev exec client -- curl -s -m 3 http://pay.pay',
    concepts: ['deep.network-policy'],
  },
  {
    id: 'deny',
    prompt: bi('Закройте пространство имён `pay` политикой запрета по умолчанию для входящего трафика. После неё до `pay` не должен дойти ни один из трёх клиентов.', 'Close namespace `pay` with a default-deny policy for incoming traffic. After it none of the three clients may reach `pay`.'),
    check: {
      when: (f) => denyIngress(f, 'pay') && reach(f, 'shop/client', 'pay.pay') !== 200 && reach(f, 'dev/client', 'pay.pay') !== 200,
      fail: [{ if: (f) => pols(f, 'pay').length > 0 && !denyIngress(f, 'pay'), say: bi('Политика есть, но она не запрещает всё: у неё должен быть пустой `podSelector: {}`, тип `Ingress` и ни одного правила `ingress`.', 'There is a policy, but it does not forbid everything: it needs an empty `podSelector: {}`, the type `Ingress` and no `ingress` rule at all.') }],
    },
    chips: 'kubectl apply -f deny.yaml',
    concepts: ['deep.default-deny'],
    hints: { H2: bi('`kind: NetworkPolicy`, `metadata: {name: deny-all, namespace: pay}`, `spec: {podSelector: {}, policyTypes: [Ingress]}`.', '`kind: NetworkPolicy`, `metadata: {name: deny-all, namespace: pay}`, `spec: {podSelector: {}, policyTypes: [Ingress]}`.') },
  },
  {
    id: 'allow-shop',
    prompt: bi(
      'Не удаляя запрет, разрешите входить в `pay` только подам из пространства имён `shop`. Клиент из `shop` должен получать ответ, а клиенты из `dev` и самого `pay` — нет.',
      'Without deleting the deny, let into `pay` only pods from namespace `shop`. The client from `shop` must get an answer, and the clients from `dev` and from `pay` itself must not.',
    ),
    check: {
      when: (f) => denyIngress(f, 'pay') && reach(f, 'shop/client', 'pay.pay') === 200 && reach(f, 'dev/client', 'pay.pay') !== 200 && reach(f, 'pay/client', 'pay.pay') !== 200,
      fail: [
        { if: (f) => !denyIngress(f, 'pay'), say: bi('Политика запрета пропала. Разрешение добавляют отдельной политикой рядом с запретом.', 'The deny policy is gone. An allow is added as a separate policy next to the deny.') },
        { if: (f) => reach(f, 'dev/client', 'pay.pay') === 200 || reach(f, 'pay/client', 'pay.pay') === 200, say: bi('Прошёл клиент не из `shop`: правило выбирает по метке пода, а не по пространству имён. Выберите пространство имён по метке `kubernetes.io/metadata.name: shop` в `namespaceSelector`.', 'A client not from `shop` got through: the rule selects by pod label, not by namespace. Select the namespace by the label `kubernetes.io/metadata.name: shop` in `namespaceSelector`.') },
      ],
    },
    chips: 'kubectl apply -f allow-shop.yaml',
    hints: { H2: bi('Вторая политика в `pay`: `podSelector: {}`, `ingress: [{from: [{namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: shop}}}]}]`.', 'A second policy in `pay`: `podSelector: {}`, `ingress: [{from: [{namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: shop}}}]}]`.') },
  },
];

// ── lesson «Вход снаружи: Ingress и Gateway API» ────────────────────────

export const GATEWAY_TASKS: Task[] = [
  {
    id: 'class',
    prompt: bi('Найдите в кластере класс шлюзов и узнайте, какой контроллер его исполняет и принял ли он класс.', 'Find the gateway class in the cluster and find out which controller serves it and whether it accepted the class.'),
    check: { when: (f) => anyOut(f, /traefik\.io\/gateway-controller/) && anyOut(f, /True/) },
    chips: 'kubectl get gatewayclass',
    concepts: ['deep.gatewayclass'],
  },
  {
    id: 'gw',
    prompt: bi('Найдите Gateway этого класса: в каком он пространстве имён, на каком адресе принимает запросы и готов ли он к работе (условие `Programmed`)?', 'Find the Gateway of this class: which namespace it is in, at which address it accepts requests, and whether it is ready (the condition `Programmed`)?'),
    check: { when: (f) => anyOut(f, /traefik-gateway/) && anyOut(f, /192\.168\.56\.2[45]\d/) },
    chips: 'kubectl get gateway -A',
    concepts: ['deep.gateway'],
  },
  {
    id: 'route',
    prompt: bi(
      'Коллега написал маршрут для магазина в файле `route.yaml`. Примените его и выясните по условиям в `status`, почему `cluster curl http://shop.example/` не получает ответа от подов `web`. Почините маршрут.',
      'A colleague wrote a route for the shop in `route.yaml`. Apply it and find out from the conditions in `status` why `cluster curl http://shop.example/` gets no answer from the `web` pods. Fix the route.',
    ),
    check: {
      when: (f) => routeCond(object(f, 'HTTPRoute', 'shop', 'shop'), 'ResolvedRefs') === 'True' && anyOut(f, /Hello from web-/),
      fail: [
        { if: (f) => !object(f, 'HTTPRoute', 'shop', 'shop'), say: bi('Маршрута пока нет: `kubectl apply -f route.yaml`.', 'There is no route yet: `kubectl apply -f route.yaml`.') },
        { if: (f) => routeCond(object(f, 'HTTPRoute', 'shop', 'shop'), 'ResolvedRefs') === 'False', say: bi('Маршрут принят шлюзом, но условие `ResolvedRefs` ложно: сервиса, на который он ссылается, нет в пространстве имён `shop`.', 'The gateway accepted the route, but the condition `ResolvedRefs` is false: the Service it refers to does not exist in namespace `shop`.') },
      ],
    },
    chips: 'kubectl -n shop describe httproute shop',
    concepts: ['deep.httproute'],
    hints: { H2: bi('В `backendRefs` указан сервис `shop-web`, а в `shop` есть только `web`: исправьте имя в файле и примените его снова.', 'The `backendRefs` name the Service `shop-web`, while `shop` has only `web`: fix the name in the file and apply it again.') },
  },
];

// ── homework «Service не отвечает» ──────────────────────────────────────

/** Four breaks on the way to two Services: a wrong targetPort, a selector typo, a deny policy, CoreDNS scaled to zero. */
export const S_LADDER: TerminalSetup = {
  hostname: 'laptop',
  ext: {
    k8s: {
      manifests: [
        ns('shop'),
        ns('pay'),
        deploy('web', 'shop', 2, 'trainer/web:1.0', { app: 'web' }),
        svc('web', 'shop', { app: 'web' }, 80, 8080),
        deploy('pay', 'pay', 2, 'trainer/web:1.0', { app: 'pay' }),
        svc('pay', 'pay', { app: 'pya' }),
        `apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata:\n  name: deny-all\n  namespace: pay\nspec:\n  podSelector: {}\n  policyTypes:\n  - Ingress\n`,
        client('shop'),
      ],
      kubectl: ['kubectl -n kube-system scale deployment coredns --replicas=0'],
    },
  },
};

export const LADDER_TASKS: Task[] = [
  {
    id: 'dns',
    prompt: bi('Из пода `client` в `shop` не находится ни одно имя, хотя по адресам поды отвечают. Верните кластеру DNS.', 'From pod `client` in `shop` no name resolves, although pods answer at their addresses. Give the cluster its DNS back.'),
    check: { when: (f) => (k8s(f).deployments.find((d) => d.ns === 'kube-system' && d.name === 'coredns')?.ready ?? 0) >= 1 },
    chips: 'kubectl -n shop exec client -- nslookup web',
    hints: { H1: bi('Посмотрите поды и Deployment в `kube-system`.', 'Look at the pods and Deployments in `kube-system`.') },
  },
  {
    id: 'web',
    prompt: bi('Добейтесь, чтобы `client` получал ответ от сервиса `web` в своём пространстве имён. Поды и Deployment не трогайте.', 'Make `client` get an answer from Service `web` in its namespace. Do not touch the pods or the Deployment.'),
    check: {
      when: (f) => reach(f, 'shop/client', 'web.shop') === 200,
      fail: [{ if: (f) => (service(f, 'shop', 'web')?.endpoints ?? 0) >= 1 && reach(f, 'shop/client', 'web.shop') !== 200, say: bi('Адреса подов в EndpointSlice есть, но соединение не проходит. Сравните `targetPort` сервиса с портом, который слушает контейнер.', 'The pod addresses are in the EndpointSlice, but the connection fails. Compare the Service’s `targetPort` with the port the container listens on.') }],
    },
    chips: 'kubectl -n shop get svc,endpointslices',
  },
  {
    id: 'pay',
    prompt: bi(
      'Добейтесь, чтобы `client` из `shop` получал ответ от сервиса `pay` в пространстве имён `pay`, причём доступ к `pay` из других пространств имён должен остаться закрытым.',
      'Make `client` from `shop` get an answer from Service `pay` in namespace `pay`, while access to `pay` from other namespaces stays closed.',
    ),
    check: {
      when: (f) => reach(f, 'shop/client', 'pay.pay') === 200 && denyIngress(f, 'pay') && (service(f, 'pay', 'pay')?.endpoints ?? 0) >= 2,
      fail: [
        { if: (f) => !denyIngress(f, 'pay'), say: bi('Политику запрета удалять не нужно: добавьте рядом разрешение для `shop`.', 'There is no need to delete the deny policy: add an allow for `shop` next to it.') },
        { if: (f) => (service(f, 'pay', 'pay')?.endpoints ?? 0) === 0, say: bi('У сервиса `pay` пустой список адресов: его селектор не находит ни одного пода.', 'Service `pay` has an empty address list: its selector finds no pod.') },
      ],
    },
    chips: 'kubectl -n pay get svc,endpointslices,networkpolicy,pods --show-labels',
  },
];

// ── homework «Две витрины на одном входе» ───────────────────────────────

export const S_TWO_SITES: TerminalSetup = {
  hostname: 'laptop',
  ext: {
    k8s: {
      addons: ['metallb', 'traefik'],
      manifests: [ns('shop'), ns('blog'), deploy('web', 'shop', 2, 'trainer/web:1.0', { app: 'web' }), svc('web', 'shop', { app: 'web' }), deploy('web', 'blog', 1, 'trainer/web:1.1', { app: 'web' }), svc('web', 'blog', { app: 'web' })],
    },
  },
};

export const TWO_SITES_TASKS: Task[] = [
  {
    id: 'shop',
    prompt: bi('Опубликуйте магазин: запрос `cluster curl http://shop.example/` должен получать ответ от подов `web` из пространства имён `shop` через имеющийся Gateway.', 'Publish the shop: the request `cluster curl http://shop.example/` must get an answer from the `web` pods of namespace `shop` through the existing Gateway.'),
    check: { when: (f) => k8s(f).objects.some((o) => o.kind === 'HTTPRoute' && o.metadata?.namespace === 'shop' && (o.spec?.hostnames ?? []).includes('shop.example') && routeCond(o, 'ResolvedRefs') === 'True') && anyOut(f, /Hello from web-\S+ \(10\.42\.\d+\.\d+\), version 1\.0/) },
    chips: 'kubectl get gateway -A',
  },
  {
    id: 'blog',
    prompt: bi('Опубликуйте блог на том же Gateway под именем `blog.example`: ответ должен приходить от подов `web` из пространства имён `blog`, версия 1.1, а магазин должен по-прежнему работать.', 'Publish the blog on the same Gateway under the name `blog.example`: the answer must come from the `web` pods of namespace `blog`, version 1.1, and the shop must keep working.'),
    check: { when: (f) => k8s(f).objects.some((o) => o.kind === 'HTTPRoute' && o.metadata?.namespace === 'blog' && (o.spec?.hostnames ?? []).includes('blog.example') && routeCond(o, 'Accepted') === 'True') && anyOut(f, /version 1\.1/) },
    chips: 'cluster curl http://blog.example/',
  },
];

export const sim = { term, cond, object };
