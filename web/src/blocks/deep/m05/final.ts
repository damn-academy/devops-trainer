// The last lesson of module 5: the module quiz (design/10 §4.1: 4–6 items,
// 5–10 minutes, at least two types, an application item) and the way to the
// module exam deep.exam.m05. The items mix the lessons, so that the quiz asks
// how the pieces of the cluster network fit together rather than repeating
// one lesson's quiz.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { src } from '../sources';
import { N } from './sources';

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

export const FINAL_QUIZ: QuizItem[] = [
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
      { match: 'ip route add 10.244.2.0/24 via 192.168.56.11', why: bi('Это адрес самого `node1`: маршрут должен вести к соседнему узлу, на котором работают поды.', 'That is `node1`’s own address: the route must lead to the neighbour where the pods live.') },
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
    concepts: ['deep.gateway-api', 'deep.metallb', 'deep.kube-proxy', 'deep.endpointslice'],
    prompt: bi('Расставьте по порядку путь запроса браузера к `shop.example` через Gateway.', 'Put in order the path of a browser’s request to `shop.example` through a Gateway.'),
    steps: [
      { id: 'lb', text: bi('запрос приходит на адрес шлюза, который выдал MetalLB', 'the request arrives at the gateway’s address that MetalLB gave') },
      { id: 'proxy', text: bi('правила kube-proxy на узле переадресуют его на под прокси шлюза', 'kube-proxy’s rules on the node redirect it to the gateway’s proxy pod') },
      { id: 'host', text: bi('прокси находит принятый маршрут с именем из заголовка Host', 'the proxy finds the accepted route with the name from the Host header') },
      { id: 'svc', text: bi('прокси берёт адреса подов сервиса из backendRefs в его EndpointSlice', 'the proxy takes the pod addresses of the Service from backendRefs out of its EndpointSlice') },
      { id: 'pod', text: bi('прокси отправляет запрос прямо одному из подов приложения', 'the proxy sends the request straight to one of the application’s pods') },
    ],
  },
];

export const final: Lesson = {
  id: 'deep.m05.final',
  block: 'deep',
  title: bi('Итоги модуля 5: проверка и экзамен', 'Module 5 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка по модулю показывает, понимаете ли вы, как связаны между собой части сети кластера, а экзамен — умеете ли вы чинить сеть подов и собирать сервис из правил на настоящей машине.',
    'The module quiz checks how the parts of the cluster network fit together, and the exam checks that you can repair a pod network and build a Service from rules on a real machine.',
  ),
  introduces: [],
  uses: ['deep.endpointslice', 'deep.kube-proxy', 'deep.network-policy', 'deep.host-gw', 'deep.mtu', 'deep.gateway-api'],
  tier: 'core',
  minutes: 10,
  sources: src([N.networking, N.service, N.gateway], [N.networkingRu, N.serviceRu, N.gateway]),
  sections: [
    {
      id: 'intro',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Пятый модуль пройден. Проверка ниже состоит из пяти заданий и занимает около десяти минут. Она спрашивает не о каком-то одном уроке, а о том, как части сети кластера работают вместе: кто создаёт адреса, маршруты и правила, как политика выбирает клиентов, сколько места отнимает туннель и какой путь проходит запрос от браузера до пода.',
        'The module is done. The quiz below has five items and takes about ten minutes. It checks not a single lesson but how the parts of the cluster network work together: who creates the addresses, routes and rules, how a policy selects its clients, how much room a tunnel takes and which path a request takes from the browser to a pod.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На [экзамене модуля](#/exam/deep.exam.m05) вы доводите до конца работу коллеги, который обновлял сеть двух узлов и не закончил. В нём четыре задачи, и все они решаются на настоящей машине Linux в браузере: нужно вернуть подам разных узлов связь через туннель, собрать сервис из правил DNAT и подобрать подам MTU. На экзамен отведено 45 минут; если вы не уложитесь, экзамен не прервётся, а время только запишется в протокол. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Подсказок нет, справка машины открыта. Если экзамен не сдан, через сутки откроется пересдача с другим вариантом задач.',
        'In [the module exam](#/exam/deep.exam.m05) you finish the work of a colleague who was upgrading the network of two nodes and did not finish. It has four tasks, all solved on a real Linux machine in the browser: give the pods on different nodes their connection through the tunnel back, build a Service from DNAT rules and choose the pods’ MTU. The exam takes 45 minutes; if you run over, it is not cut off, and the time only goes into the record. It passes with 70 points of 100 and both required tasks solved. There are no hints, the machine’s documentation is open, and a retake with another variant opens after a day.',
      ),
    },
  ],
};
