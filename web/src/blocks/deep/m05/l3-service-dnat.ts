// Module 5, lesson 3 «Service своими руками: адрес, которого нет ни на одном
// интерфейсе». The core idea first, as a switchboard number: one number for
// the whole department, an operator who connects each call to someone on
// duty, and remembers who talks to whom. On the node of the first lesson the
// learner builds this with DNAT rules laid out like kube-proxy's chains,
// meets conntrack and br_netfilter, and opens a node port.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { SVC_LAB } from './practice/tasks-svc';
import { figure, mcq, options, quiz, step, text } from '../shared';
import { src } from '../sources';
import { practiceLink } from './practice/lesson';
import { N } from './sources';

export const SVC_DNAT_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m05-ping-clusterip',
    bi('Почему `ping` на ClusterIP сервиса обычно не получает ответа, хотя `curl` на тот же адрес работает?', 'Why does `ping` to a Service’s ClusterIP usually get no answer, although `curl` to the same address works?'),
    options(
      [bi('Адреса нет ни на одном интерфейсе, а правила DNAT ловят только TCP или UDP на портах сервиса.', 'No interface has the address, and the DNAT rules catch only TCP or UDP on the Service’s ports.'), bi('ICMP не совпадает ни с одним правилом и уходит по маршруту в никуда.', 'ICMP matches no rule and goes along the routes to nowhere.')],
      [bi('Межсетевой экран кластера запрещает ICMP ко всем адресам сервисов, чтобы их не нашли сканеры портов.', 'The cluster’s firewall forbids ICMP to every Service address, so that port scanners cannot find them at all.'), bi('Запрета нет: ответить на ping просто некому.', 'There is no ban: there is simply nobody to answer the ping.')],
      [bi('Поды за сервисом не отвечают на ping.', 'The pods behind the Service do not answer ping.'), bi('Поды отвечают на ping по своим адресам; до них пакет ping не доходит.', 'Pods answer ping at their own addresses; the ping packet never reaches them.')],
    ),
    ['deep.clusterip', 'deep.dnat'],
  ),
  mcq(
    'deep.q.m05-probability',
    bi(
      'За сервисом три пода. Первое правило цепочки отправляет в первый под с вероятностью 1/3. С какой вероятностью второе правило должно отправлять во второй под, чтобы все три получали поровну?',
      'Three pods are behind a Service. The chain’s first rule sends to the first pod with probability 1/3. With which probability must the second rule send to the second pod so that all three get an equal share?',
    ),
    options(
      [bi('1/2', '1/2'), bi('До второго правила доходят 2/3 пакетов, и половина из них — это 1/3 от всех. Третье правило забирает остаток без условия.', '2/3 of the packets reach the second rule, and half of them is 1/3 of all. The third rule takes the rest unconditionally.')],
      [bi('1/3', '1/3'), bi('Тогда второй под получил бы 2/9 пакетов, а третий 4/9.', 'Then the second pod would get 2/9 of the packets and the third 4/9.')],
      [bi('2/3', '2/3'), bi('Тогда второй под получил бы 4/9 пакетов.', 'Then the second pod would get 4/9 of the packets.')],
    ),
    ['deep.kube-proxy'],
  ),
];

const INTRO = bi(
  'Машина урока — узел кластера из первого урока. Плагин уже запустил три пода: `web-1` (`10.244.1.2`) и `web-2` (`10.244.1.3`) отвечают на порту 8080 строкой «hello from» и своим именем, а в поде `client` (`10.244.1.4`) есть `curl`. Сервисного адреса `10.96.0.10` пока нет нигде.',
  'The lesson’s machine is the cluster node of the first lesson. The plugin has already started three pods: `web-1` (`10.244.1.2`) and `web-2` (`10.244.1.3`) answer on port 8080 with “hello from” and their name, and pod `client` (`10.244.1.4`) has `curl`. The service address `10.96.0.10` does not exist anywhere yet.',
);

export const serviceDnatLesson: Lesson = {
  id: 'deep.service-dnat',
  block: 'deep',
  title: bi('Service своими руками: адрес, которого нет ни на одном интерфейсе', 'A Service by hand: an address no interface has'),
  summary: bi(
    'ClusterIP — адрес, которого нет ни на одном интерфейсе. Его делают правила DNAT на каждом узле: они переписывают адрес получателя на адрес одного из подов, выбирая под случайно, а conntrack помнит выбор для всего соединения. kube-proxy пишет такие правила за вас.',
    'A ClusterIP is an address no interface has. DNAT rules on every node make it work: they rewrite the destination to the address of one of the pods, choosing the pod at random, and conntrack remembers the choice for the whole connection. kube-proxy writes these rules for you.',
  ),
  introduces: ['deep.service', 'deep.clusterip', 'deep.dnat', 'deep.br-netfilter', 'deep.nodeport'],
  uses: ['deep.nat', 'deep.conntrack', 'deep.netfilter', 'deep.bridge', 'deep.cni-plugin'],
  tier: 'core',
  minutes: 45,
  sources: src([N.service, N.virtualIps, N.iptablesExt, N.networkPrereq], [N.serviceRu, N.virtualIps, N.iptablesExt, N.networkPrereq]),
  sections: [
    text(
      'hook',
      'Поды смертны: Deployment заменяет их при каждом обновлении, и новый под получает новый адрес. Клиенту нужен адрес, который не меняется, пока живёт само приложение, и запросы по нему должны расходиться по всем живым подам.',
      'Pods are mortal: a Deployment replaces them at every update, and a new pod gets a new address. A client needs an address that does not change while the application itself lives, and the requests to it have to spread over all the live pods.',
      'hook',
    ),
    text(
      'idea',
      'Представьте телефон справочной службы. У службы один короткий номер, но сам номер не стоит ни на одном столе. Когда вы звоните, оператор соединяет вас с одним из дежурных, а пока идёт разговор, помнит, кого с кем соединил, и не переключает вас посреди фразы. Дежурные меняются, номер остаётся прежним.\n\n[[deep.service|Service]] в Kubernetes устроен так же. Его постоянный адрес, [[deep.clusterip|ClusterIP]], не назначен ни одному интерфейсу. Роль оператора играет [[deep.dnat|DNAT]] — правило netfilter, которое переписывает адрес получателя в пакете на адрес одного из подов. Память оператора — это conntrack из урока о сети контейнера: по его записи все пакеты соединения идут к тому же поду, а ответы возвращаются с адресом сервиса.',
      'Picture the phone of an information desk. The desk has one short number, but the number does not ring on any particular phone. When you call, the operator puts you through to one of the people on duty, and while you talk, remembers who was connected to whom and does not switch you in mid-sentence. The people on duty change; the number stays.\n\nA [[deep.service|Service]] in Kubernetes works the same way. Its permanent address, the [[deep.clusterip|ClusterIP]], is assigned to no interface. The operator is [[deep.dnat|DNAT]], a netfilter rule that rewrites the destination address in a packet to the address of one of the pods. The operator’s memory is conntrack from the lesson on the container network: by its record, all packets of a connection go to the same pod and the replies come back with the service address.',
    ),
    figure(
      'fig-call',
      `
 client ── curl 10.96.0.10:80 ──▶ правило DNAT узла
                                 │ 10.96.0.10:80 → 10.244.1.2:8080
                                 ▼
                              web-1 отвечает
 client ◀── от 10.96.0.10:80 ── conntrack возвращает адрес сервиса`,
      `
 client ── curl 10.96.0.10:80 ──▶ the node's DNAT rule
                                 │ 10.96.0.10:80 → 10.244.1.2:8080
                                 ▼
                              web-1 answers
 client ◀── from 10.96.0.10:80 ── conntrack restores the service address`,
    ),
    step('try-direct', SVC_LAB, ['direct'], { intro: INTRO }),
    text(
      'chains',
      'Правила сложим так же, как их складывает kube-proxy, только с префиксом `LAB` вместо `KUBE`. В таблице `nat` будет общая цепочка `LAB-SERVICES`, куда смотрят все пакеты, а в ней по правилу на каждый сервис. Подключить её надо в два места. Цепочка `PREROUTING` видит пакеты, которые пришли на узел снаружи или из подов, а `OUTPUT` — пакеты, которые отправили программы самого узла. Начнём с одного пода, чтобы увидеть сам DNAT.',
      'Let us lay out the rules the way kube-proxy lays them out, only with the prefix `LAB` instead of `KUBE`. The `nat` table gets a common chain `LAB-SERVICES` that all packets look into, with one rule per service in it. It has to be hooked into two places. The chain `PREROUTING` sees packets that arrived at the node from outside or from pods, and `OUTPUT` sees packets sent by the node’s own programs. We start with one pod to see DNAT itself.',
    ),
    step('try-one', SVC_LAB, ['one']),
    text(
      'balance',
      'Одного пода мало: нужно раздавать запросы на всех. В iptables нет правила «выбери один из N». kube-proxy обходится модулем `statistic`, который срабатывает с заданной вероятностью. Для двух подов первое правило с вероятностью 0,5 отправляет пакет к первому поду, а второе без условия забирает остальные. Каждому поду kube-proxy отводит свою цепочку `KUBE-SEP-…` с одним правилом DNAT, а выбор между ними делает в цепочке сервиса `KUBE-SVC-…`. Сделаем то же самое.',
      'One pod is not enough: the requests have to go to all of them. iptables has no rule “pick one of N”. kube-proxy makes do with the module `statistic`, which matches with a given probability. For two pods the first rule sends a packet to the first pod with probability 0.5, and the second one takes the rest unconditionally. kube-proxy gives each pod its own chain `KUBE-SEP-…` with one DNAT rule and makes the choice between them in the service chain `KUBE-SVC-…`. Let us do the same.',
    ),
    step('try-balance', SVC_LAB, ['balance', 'conntrack']),
    quiz('quiz-prob', 'deep.q.m05-probability'),
    text(
      'bridge',
      'До сих пор запросы шли с самого узла. Под `client` подключён к тому же мосту `cni0`, что и веб-поды, и здесь кроется ловушка. Запрос клиента на `10.96.0.10` уходит на шлюз, то есть в стек узла, где его переписывает DNAT. Ответ пода адресован клиенту, соседу по мосту, и мост передаёт его сам, минуя netfilter. Помочь может модуль ядра [[deep.br-netfilter|br_netfilter]]: с ним мост показывает свои кадры netfilter. Поэтому каждый сетевой плагин и инструкция по установке Kubernetes требуют его включить.',
      'So far the requests came from the node itself. Pod `client` is plugged into the same bridge `cni0` as the web pods, and there lies a trap. The client’s request to `10.96.0.10` goes to the gateway, that is, into the node’s stack, where DNAT rewrites it. The pod’s reply is addressed to the client, a neighbour on the bridge, and the bridge passes it by itself, bypassing netfilter. The kernel module [[deep.br-netfilter|br_netfilter]] helps: with it, the bridge shows its frames to netfilter. That is why every network plugin and the Kubernetes installation guide require turning it on.',
    ),
    step('try-pod', SVC_LAB, ['from-pod']),
    text(
      'nodeport',
      'Последний шаг выводит сервис за пределы кластера. Программам вне кластера ClusterIP недоступен: этот адрес знают только правила на узлах. Тип [[deep.nodeport|NodePort]] открывает сервис на одном и том же порту каждого узла, по умолчанию из диапазона 30000–32767. kube-proxy делает это ещё одним правилом: пакеты на этот порт любого адреса самого узла идут в ту же цепочку сервиса. «Адрес самого узла» проверяет модуль `addrtype` с условием `--dst-type LOCAL`.',
      'The last step takes the service beyond the cluster. Programs outside the cluster cannot use a ClusterIP: only the rules on the nodes know this address. The type [[deep.nodeport|NodePort]] opens the service on the same port of every node, by default from the range 30000–32767. kube-proxy does it with one more rule: packets to that port of any of the node’s own addresses go into the same service chain. The module `addrtype` with the condition `--dst-type LOCAL` checks for “the node’s own address”.',
    ),
    step('try-nodeport', SVC_LAB, ['nodeport']),
    quiz('quiz-ping', 'deep.q.m05-ping-clusterip'),
    text(
      'kube-proxy',
      'Всё, что вы сейчас набрали руками, kube-proxy делает на каждом узле сам. Он следит в API за объектами Service и за списками адресов подов и переписывает правила, как только что-то меняется. В следующем уроке вы увидите его правила в кластере и найдёте в них те же цепочки. Схема ниже показывает их полностью; к ней удобно вернуться после следующего урока.',
      'Everything you have just typed by hand, kube-proxy does on every node by itself. It watches the Service objects and the lists of pod addresses in the API and rewrites the rules as soon as something changes. In the next lesson you will see its rules in a cluster and find the same chains in them. The diagram below shows them in full; it is handy to come back to it after the next lesson.',
    ),
    { id: 'd-kube-proxy', kind: 'explainer', step: 'look', explainer: 'deep.d.kube-proxy', howto: bi('Щёлкните любой элемент схемы, и под ней откроется карточка: что это, кто это создаёт и какой командой это увидеть на настоящем узле. Схема неподвижна, её удобно разбирать вслух по стрелкам.', 'Click any element of the diagram to open a card under it: what it is, who creates it and which command shows it on a real node. The diagram does not move; it is handy for walking through aloud along the arrows.') },
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'ClusterIP — адрес без интерфейса. Его ловит правило в цепочке `KUBE-SERVICES`, цепочка сервиса `KUBE-SVC-…` выбирает под с помощью модуля `statistic`, а цепочка пода `KUBE-SEP-…` переписывает получателя правилом DNAT. Conntrack запоминает выбор для всего соединения и возвращает в ответы адрес сервиса. Для подов на одном мосту это работает только с `br_netfilter`. NodePort — ещё одно правило, которое ловит порт на адресах самого узла.',
        'A ClusterIP is an address without an interface. A rule in the chain `KUBE-SERVICES` catches it, the service chain `KUBE-SVC-…` picks a pod with the module `statistic`, and the pod chain `KUBE-SEP-…` rewrites the destination with a DNAT rule. Conntrack remembers the choice for the whole connection and puts the service address back into the replies. For pods on one bridge this works only with `br_netfilter`. A NodePort is one more rule that catches a port on the node’s own addresses.',
      ),
    },
    practiceLink('practice-service'),
  ],
};
