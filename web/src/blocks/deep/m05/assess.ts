// The module quiz (lesson deep.m05.quiz) and the module exam (deep.m05.exam)
// of module 5, per design/10 §4.1 and §6: the quiz mixes five task types
// with two application tasks; the exam is a shift of tickets on fresh
// simulated clusters, critical tasks plus a threshold, two variants through
// pools, the kubernetes.io mirror, kubectl explain and --help as the only
// open docs, a retake after 24 hours with a new variant.

import { bi } from '../../../core/i18n';
import type { Exam, Facts, Lesson, QuizItem, TerminalSetup } from '../../../core/types';
import type { K8sFacts } from '../../../engine/kube-lite/facts';
import { client, deploy, ns, svc } from '../../kubernetes/setups';
import { src } from '../sources';
import { N } from './sources';
import { mcq, options } from '../shared';
import { S_DNS, S_NETPOL, S_TWO_SITES, S_TYPES } from './practice/sim';

// ── the module quiz ──────────────────────────────────────────────────────

const POLICY = `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-shop
  namespace: pay
spec:
  podSelector: {}
  ingress:
  - from:
    - podSelector:
        matchLabels:
          kubernetes.io/metadata.name: shop`;

export const MODULE_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m05-who-writes',
    kind: 'match',
    concepts: ['deep.endpointslice', 'deep.kube-proxy', 'deep.gateway'],
    prompt: bi('Сопоставьте, что появляется в кластере, с тем, кто это создаёт.', 'Match what appears in the cluster with who creates it.'),
    pairs: [
      { id: 'slice', left: bi('адреса подов в EndpointSlice', 'pod addresses in an EndpointSlice'), right: bi('контроллер в kube-controller-manager', 'a controller in kube-controller-manager') },
      { id: 'chains', left: bi('цепочки KUBE-SVC-… на узле', 'KUBE-SVC-… chains on a node'), right: 'kube-proxy' },
      { id: 'lbip', left: bi('адрес в status.loadBalancer сервиса', 'the address in a Service’s status.loadBalancer'), right: 'MetalLB' },
      { id: 'podip', left: bi('адрес на интерфейсе eth0 пода', 'the address on a pod’s eth0'), right: bi('плагин CNI', 'the CNI plugin') },
      { id: 'route', left: 'HTTPRoute', right: bi('команда приложения', 'the application team') },
    ],
  },
  {
    id: 'deep.q.m05-policy-bug',
    kind: 'bugfind',
    concepts: ['deep.network-policy'],
    prompt: bi('Политика должна пускать в `pay` только поды из пространства имён `shop`, но после неё до `pay` не доходит никто. Найдите строку с ошибкой.', 'The policy must let into `pay` only pods from namespace `shop`, but after it nobody reaches `pay`. Find the line with the bug.'),
    code: POLICY,
    lang: 'yaml',
    bug: [10],
    why: {
      7: bi('Пустой `podSelector` выбирает все поды `pay`, так и задумано.', 'An empty `podSelector` selects every pod of `pay`, as intended.'),
      10: bi('`podSelector` в правиле ищет поды с такой меткой в самом `pay`, а нужен `namespaceSelector`: метку `kubernetes.io/metadata.name` носит пространство имён.', '`podSelector` in a rule looks for pods with that label in `pay` itself, while `namespaceSelector` is needed: the label `kubernetes.io/metadata.name` is carried by the namespace.'),
      12: bi('Метка и её значение верны: так Kubernetes помечает каждое пространство имён.', 'The label and its value are right: Kubernetes labels every namespace this way.'),
    },
  },
  {
    id: 'deep.q.m05-route-fill',
    kind: 'fill-command',
    concepts: ['deep.host-gw'],
    prompt: bi('Узел `node1` (`192.168.56.11`) и узел `node2` (`192.168.56.12`) стоят в одной сети, поды `node2` получают адреса из `10.244.2.0/24`. Допишите маршрут на `node1`, который ведёт к подам `node2`.', 'Node `node1` (`192.168.56.11`) and node `node2` (`192.168.56.12`) share one network; the pods of `node2` get addresses from `10.244.2.0/24`. Complete the route on `node1` that leads to the pods of `node2`.'),
    template: 'ip route add 10.244.2.0/24 via ___',
    answers: ['ip route add 10.244.2.0/24 via 192.168.56.12'],
    misconceptions: [
      { match: 'ip route add 10.244.2.0/24 via 192.168.56.11', why: bi('Это адрес самого `node1`: маршрут должен вести к соседу, на котором живут поды.', 'That is `node1`’s own address: the route must lead to the neighbour where the pods live.') },
      { match: 'ip route add 10.244.2.0/24 via 10.244.2.1', why: bi('Мост `node2` не сосед `node1`: до него самого ещё нужно дойти через `node2`.', '`node2`’s bridge is not a neighbour of `node1`: it can only be reached through `node2` itself.') },
    ],
  },
  mcq(
    'deep.q.m05-jumbo',
    bi('Сеть между узлами пропускает пакеты до 9000 байт, а плагин строит туннель VXLAN. Какой MTU ему стоит дать интерфейсам подов?', 'The network between the nodes passes packets of up to 9000 bytes, and the plugin builds a VXLAN tunnel. Which MTU should it give the pods’ interfaces?'),
    options(
      [bi('8950', '8950'), bi('Обёртка VXLAN занимает 50 байт при любом MTU сети узлов.', 'The VXLAN wrapping takes 50 bytes whatever the node network’s MTU.')],
      [bi('1450', '1450'), bi('Так было бы для сети в 1500 байт; здесь поды зря отказались бы от больших пакетов.', 'That would be right for a 1500-byte network; here the pods would give up large packets for nothing.')],
      [bi('9000', '9000'), bi('Пакет пода в 9000 байт после обёртки не поместится в сеть узлов.', 'A 9000-byte pod packet will not fit into the node network once wrapped.')],
    ),
    ['deep.mtu'],
  ),
  {
    id: 'deep.q.m05-way-in',
    kind: 'order',
    concepts: ['deep.gateway-api', 'deep.metallb', 'deep.kube-proxy'],
    prompt: bi('Расставьте по порядку путь запроса браузера к `shop.example` через Gateway.', 'Put in order the path of a browser’s request to `shop.example` through a Gateway.'),
    steps: [
      { id: 'lb', text: bi('запрос приходит на адрес шлюза, который выдал MetalLB', 'the request arrives at the gateway’s address that MetalLB gave') },
      { id: 'proxy', text: bi('правила kube-proxy на узле переадресуют его на под прокси шлюза', 'kube-proxy’s rules on the node redirect it to the gateway’s proxy pod') },
      { id: 'host', text: bi('прокси находит принятый маршрут с именем из заголовка Host', 'the proxy finds the accepted route with the name from the Host header') },
      { id: 'svc', text: bi('прокси отправляет запрос сервису из backendRefs маршрута', 'the proxy sends the request to the Service from the route’s backendRefs') },
      { id: 'pod', text: bi('DNAT на узле прокси переписывает адрес сервиса на адрес пода приложения', 'DNAT on the proxy’s node rewrites the Service address to an application pod’s address') },
    ],
  },
];

export const quizLesson: Lesson = {
  id: 'deep.m05.quiz',
  block: 'deep',
  title: bi('Проверка по модулю 5', 'Module 5 quiz'),
  summary: bi('Пять заданий по всему модулю: кто что создаёт, политика с ошибкой, маршрут между узлами, MTU туннеля и путь запроса через шлюз.', 'Five tasks over the whole module: who creates what, a policy with a bug, a route between nodes, the tunnel’s MTU and a request’s path through a gateway.'),
  introduces: [],
  uses: ['deep.endpointslice', 'deep.kube-proxy', 'deep.network-policy', 'deep.host-gw', 'deep.mtu', 'deep.gateway-api'],
  tier: 'core',
  minutes: 10,
  sources: src([N.networking, N.service, N.gateway], [N.networkingRu, N.serviceRu, N.gateway]),
  sections: [
    { id: 'intro', kind: 'text', step: 'hook', body: bi('Проверка займёт около десяти минут. Задания открыты в любом порядке, а после ответа видно объяснение и ссылка на урок, где об этом шла речь.', 'The quiz takes about ten minutes. The tasks can be done in any order, and after an answer you see the explanation and a link to the lesson that covered it.') },
    { id: 'quiz', kind: 'quiz', step: 'exit', items: MODULE_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'Экзамен модуля — шесть заявок на свежих кластерах в симуляторе: [открыть экзамен](#/exam/deep.m05.exam). Документация открыта только на kubernetes.io и в справке команд, а пересдать экзамен можно через сутки с новым вариантом.',
        'The module exam is six tickets on fresh clusters in the simulator: [open the exam](#/exam/deep.m05.exam). Documentation is open only on kubernetes.io and in the commands’ help, and the exam can be retaken after a day with a new variant.',
      ),
    },
  ],
};

// ── the module exam ──────────────────────────────────────────────────────

type Obj = Record<string, any>;
const k8s = (f: Facts) => f.k8s as K8sFacts;
const reach = (f: Facts, from: string, to: string) => k8s(f).reach?.find((r) => r.from === from && r.to === to)?.status ?? 0;
const obj = (f: Facts, kind: string, n: string, name: string): Obj | undefined => k8s(f).objects.find((o) => o.kind === kind && o.metadata?.name === name && o.metadata?.namespace === n);
const podUids = (f: Facts, n: string) => k8s(f).objects.filter((o) => o.kind === 'Pod' && o.metadata?.namespace === n && o.metadata?.name?.startsWith('web-')).map((o) => o.metadata.uid).sort().join(',');
const routeOk = (f: Facts, n: string, host: string) =>
  k8s(f).objects.some((o) => o.kind === 'HTTPRoute' && o.metadata?.namespace === n && (o.spec?.hostnames ?? []).includes(host) && ((o.status?.parents ?? [])[0]?.conditions ?? []).every((c: Obj) => c.status === 'True') && ((o.status?.parents ?? [])[0]?.conditions ?? []).length >= 2);

const shop = (svcYaml: string): TerminalSetup => ({ hostname: 'laptop', ext: { k8s: { manifests: [ns('shop'), deploy('web', 'shop', 2, 'trainer/web:1.0', { app: 'web' }), svcYaml, client('shop')] } } });
/** Variant A: the Service sends to port 8080, the container listens on 80. Variant B: a selector typo. */
export const E_PORT = shop(svc('web', 'shop', { app: 'web' }, 80, 8080));
export const E_SELECTOR = shop(svc('web', 'shop', { app: 'wbe' }));
export const E_DNS: TerminalSetup = { hostname: 'laptop', ext: { k8s: { manifests: [ns('shop'), deploy('web', 'shop', 2, 'trainer/web:1.0', { app: 'web' }), svc('web', 'shop', { app: 'web' }), client('shop')], kubectl: ['kubectl -n kube-system scale deployment coredns --replicas=0'] } } };

const SVC_PROMPT = bi(
  'Заявка от команды магазина: «Сервис `web` в пространстве имён `shop` не отвечает». Под `client` в `shop` должен получать ответ по адресу `http://web`. Поды не пересоздавайте.',
  'A ticket from the shop team: “Service `web` in namespace `shop` does not answer”. Pod `client` in `shop` must get an answer at `http://web`. Do not recreate the pods.',
);
const svcFixed = (f: Facts, start?: Facts) => reach(f, 'shop/client', 'web.shop') === 200 && (!start || podUids(f, 'shop') === podUids(start, 'shop'));

export const M05_EXAM: Exam = {
  id: 'deep.m05.exam',
  block: 'deep',
  title: bi('Экзамен модуля 5: смена в сети кластера', 'Module 5 exam: a shift on the cluster network'),
  intro: bi(
    'Перед вами шесть заявок из трекера, и у каждой свой свежий кластер. Сначала выясните, что сломано, потом чините так, как сказано в заявке. Открыты только страницы kubernetes.io, `kubectl explain` и справка `--help`, а проверка читает состояние кластера, а не набранные команды. Для сдачи нужно набрать 70 процентов и выполнить все обязательные заявки.',
    'Six tickets from the tracker, each with its own fresh cluster. First work out what is broken, then fix it the way the ticket says. Only kubernetes.io, `kubectl explain` and the `--help` output are open, and the check reads the state of the cluster, not the commands typed. To pass you need 70 percent and every mandatory ticket done.',
  ),
  story: bi(
    'Вы дежурный инженер платформенной команды интернет-магазина. За смену пришли заявки от команд магазина, платежей и блога.',
    'You are the on-call engineer of an online shop’s platform team. During the shift, tickets came in from the shop, payments and blog teams.',
  ),
  minutes: 60,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: ['kubernetes.io', 'kubectl-explain', 'help'],
  tasks: [
    { id: 'svc-port', pool: 'svc', weight: 2, critical: true, kind: 'task', setup: E_PORT, task: { id: 'x-svc-port', prompt: SVC_PROMPT, check: { when: svcFixed }, concepts: ['deep.service', 'deep.endpointslice'] } },
    { id: 'svc-selector', pool: 'svc', weight: 2, critical: true, kind: 'task', setup: E_SELECTOR, task: { id: 'x-svc-selector', prompt: SVC_PROMPT, check: { when: svcFixed }, concepts: ['deep.service', 'deep.endpointslice'] } },
    {
      id: 'dns',
      weight: 1,
      critical: true,
      kind: 'task',
      setup: E_DNS,
      task: {
        id: 'x-dns',
        prompt: bi('Заявка: «Из подов не находится ни одно имя, хотя по адресам всё отвечает». Верните кластеру имена.', 'A ticket: “No name resolves from the pods, although everything answers at its address”. Give the cluster its names back.'),
        check: { when: (f) => (k8s(f).deployments.find((d) => d.ns === 'kube-system' && d.name === 'coredns')?.ready ?? 0) >= 1 },
        concepts: ['deep.coredns'],
      },
    },
    {
      id: 'netpol',
      weight: 2,
      critical: true,
      kind: 'task',
      setup: S_NETPOL,
      task: {
        id: 'x-netpol',
        prompt: bi('Заявка от службы безопасности: «Платёжный сервис `pay` в пространстве имён `pay` открыт всему кластеру». Оставьте доступ к нему только подам из пространства имён `shop`.', 'A ticket from security: “The payment Service `pay` in namespace `pay` is open to the whole cluster”. Leave access to it only to pods from namespace `shop`.'),
        check: { when: (f) => reach(f, 'shop/client', 'pay.pay') === 200 && reach(f, 'dev/client', 'pay.pay') !== 200 && reach(f, 'pay/client', 'pay.pay') !== 200 },
        concepts: ['deep.network-policy'],
      },
    },
    {
      id: 'lb',
      weight: 1,
      kind: 'task',
      setup: S_TYPES,
      task: {
        id: 'x-lb',
        prompt: bi('Заявка: «Сервису `web` в пространстве имён `default` нужен собственный адрес в сети офиса». В кластере работает MetalLB.', 'A ticket: “Service `web` in namespace `default` needs its own address on the office network”. MetalLB runs in the cluster.'),
        check: { when: (f) => obj(f, 'Service', 'default', 'web')?.spec?.type === 'LoadBalancer' && !!obj(f, 'Service', 'default', 'web')?.status?.loadBalancer?.ingress?.[0]?.ip },
        concepts: ['deep.loadbalancer', 'deep.metallb'],
      },
    },
    {
      id: 'headless',
      weight: 1,
      kind: 'task',
      setup: S_DNS,
      task: {
        id: 'x-headless',
        prompt: bi('Заявка: «Клиенту в `shop` нужны адреса всех подов `web` по одному имени `web-pods`». Сделайте такое имя, не трогая сервис `web`.', 'A ticket: “A client in `shop` needs the addresses of all `web` pods under one name, `web-pods`”. Make such a name without touching Service `web`.'),
        check: { when: (f) => { const s = obj(f, 'Service', 'shop', 'web-pods'); return s?.spec?.clusterIP === 'None' && s?.spec?.selector?.app === 'web'; } },
        concepts: ['deep.headless'],
      },
    },
    {
      id: 'sites',
      weight: 2,
      critical: true,
      kind: 'task',
      setup: S_TWO_SITES,
      task: {
        id: 'x-sites',
        prompt: bi('Заявка от команды блога: «Опубликуйте блог под именем `blog.example` на общем шлюзе `traefik-gateway`». Приложение работает в пространстве имён `blog` за сервисом `web`.', 'A ticket from the blog team: “Publish the blog as `blog.example` on the shared gateway `traefik-gateway`”. The application runs in namespace `blog` behind Service `web`.'),
        check: { when: (f) => routeOk(f, 'blog', 'blog.example') },
        concepts: ['deep.httproute'],
      },
    },
  ],
  explain: [
    {
      id: 'mtu',
      prompt: bi('Почему при плагине с туннелем VXLAN интерфейсы подов получают MTU меньше, чем у сети узлов, и что сломается, если этого не сделать?', 'Why do pod interfaces get a smaller MTU than the node network with a VXLAN plugin, and what breaks if this is not done?'),
      keyPoints: [bi('обёртка VXLAN добавляет 50 байт', 'the VXLAN wrapping adds 50 bytes'), bi('большие пакеты с запретом дробления теряются', 'large packets with fragmentation forbidden are lost'), bi('маленькие запросы проходят, а большие ответы зависают', 'small requests pass while large replies hang')],
    },
    {
      id: 'kube-proxy',
      prompt: bi('Что делает kube-proxy и чего он не делает?', 'What does kube-proxy do and what does it not do?'),
      keyPoints: [bi('читает Service и EndpointSlice из API', 'reads Services and EndpointSlices from the API'), bi('пишет правила DNAT на каждом узле', 'writes DNAT rules on every node'), bi('сам пакеты не пересылает', 'forwards no packets itself')],
    },
  ],
};
