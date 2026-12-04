// Module 5, lesson 2 «Поды на разных узлах: маршруты, VXLAN и MTU». The core
// idea first, as post between two buildings: either every post office knows
// which building holds which flats (a route), or the letter goes inside a
// building-to-building envelope (VXLAN), and the envelope takes room (MTU).
// Practice on two nodes built as network namespaces on one real machine.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem, Section } from '../../../core/types';
import { NODES_LAB } from './tasks-nodes';
import { figure, mcq, options, quiz, step, text } from '../shared';
import { src } from '../sources';
import { N } from './sources';

export const NODES_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m05-hostgw-subnets',
    bi(
      'Узлы кластера переехали в две разные подсети облака, между ними теперь маршрутизатор облака. Плагин работал маршрутами через узлы. Что случится с пакетами между подами разных узлов?',
      'The cluster’s nodes moved into two different cloud subnets, with the cloud’s router between them now. The plugin used routes through the nodes. What happens to packets between pods on different nodes?',
    ),
    options(
      [bi('Они перестанут доходить: маршрутизатор облака не знает подсетей подов.', 'They stop arriving: the cloud’s router does not know the pod subnets.'), bi('Пакет уходит в сеть с адресом пода назначения, и маршрутизатор между подсетями не знает, куда его деть. Поможет туннель или объявление подсетей маршрутизатору.', 'The packet goes onto the network with the destination pod’s address, and the router between the subnets does not know where to put it. A tunnel helps, or announcing the subnets to the router.')],
      [bi('Ничего: маршрут через узел работает в любой сети.', 'Nothing: a route through a node works on any network.'), bi('Маршрут `via <адрес узла>` требует, чтобы узел был соседом в той же сети; через маршрутизатор такой шаг не сделать.', 'A route `via <node address>` requires the node to be a neighbour on the same network; such a hop cannot cross a router.')],
      [bi('Узлы начнут подменять адреса подов своими.', 'The nodes start rewriting pod addresses with their own.'), bi('Подмены между подами сетевая модель как раз запрещает, и сам по себе маршрут её не включает.', 'The network model forbids exactly that between pods, and a route does not turn it on by itself.')],
    ),
    ['deep.host-gw'],
  ),
  mcq(
    'deep.q.m05-mtu',
    bi(
      'После перехода плагина на VXLAN ping между подами разных узлов проходит, `curl` маленькой страницы работает, а скачивание большого файла из пода на другом узле зависает. С чего начать?',
      'After the plugin moved to VXLAN, ping between pods on different nodes works, `curl` of a small page works, but downloading a large file from a pod on another node hangs. Where do you start?',
    ),
    options(
      [bi('Сравнить MTU пода и туннеля: под, вероятно, отправляет пакеты по 1500 байт, а в туннель помещается 1450.', 'Compare the pod’s MTU with the tunnel’s: the pod likely sends 1500 bytes.'), bi('Маленькие пакеты помещаются в туннель, а большие с запретом дробления теряются. Проверить это можно командой `ping -M do -s 1472`.', 'Small packets fit into the tunnel, while large ones with the DF bit set are lost. The check is `ping -M do -s 1472`.')],
      [bi('Проверить DNS кластера: возможно, имя сервиса находится не всегда.', 'Check the cluster DNS: perhaps the Service name does not resolve every time.'), bi('Маленькие запросы к тому же адресу проходят, значит имя находится.', 'Small requests to the same address pass, so the name resolves.')],
      [bi('Открыть порт 4789 на межсетевом экране.', 'Open port 4789 on the firewall.'), bi('Если бы порт был закрыт, не прошёл бы и ping.', 'If the port were closed, ping would not pass either.')],
    ),
    ['deep.mtu', 'deep.vxlan'],
  ),
];

const INTRO = bi(
  'На машине урока два узла кластера. Каждый узел — отдельное сетевое пространство имён со своими интерфейсами и маршрутами, оба подключены к коммутатору `lan`. На `node1` работают поды `pod-a` и `pod-b`, на `node2` — под `pod-c`; их запустил плагин из прошлого урока.',
  'The lesson’s machine holds two cluster nodes. Each node is a separate network namespace with its own interfaces and routes, and both are plugged into the switch `lan`. Pods `pod-a` and `pod-b` run on `node1`, pod `pod-c` on `node2`; the plugin of the previous lesson started them.',
);

const podNetwork = (id: string, intro: { ru: string; en: string }, howto: { ru: string; en: string }, params: Record<string, string | number | boolean>): Section[] => [
  { id: `${id}-intro`, kind: 'text', step: 'look', body: bi(intro.ru, intro.en) },
  { id, kind: 'explainer', step: 'look', explainer: 'k8s.pod-network', howto: bi(howto.ru, howto.en), params },
];

export const nodesLesson: Lesson = {
  id: 'deep.node-routes',
  block: 'deep',
  title: bi('Поды на разных узлах: маршруты, VXLAN и MTU', 'Pods on different nodes: routes, VXLAN and MTU'),
  summary: bi(
    'Пакет пода на другой узел доставляют двумя способами: маршрутом через соседний узел, если сеть между узлами это позволяет, или в обёртке VXLAN, которую сеть видит как обычный пакет между узлами. Обёртка занимает 50 байт, и MTU пода должен это учитывать.',
    'A pod’s packet to another node is delivered in one of two ways: by a route through the neighbouring node, if the network between the nodes allows it, or wrapped in VXLAN, which the network sees as an ordinary packet between nodes. The wrapping takes 50 bytes, and the pod’s MTU has to allow for that.',
  ),
  introduces: ['deep.host-gw', 'deep.vxlan', 'deep.mtu'],
  uses: ['deep.network-model', 'deep.pod-cidr', 'deep.cni-plugin', 'deep.bridge', 'deep.ip-forward'],
  tier: 'core',
  minutes: 50,
  sources: src([N.networking, N.flannelBackends, N.vxlanRfc, N.ipLink], [N.networkingRu, N.flannelBackends, N.vxlanRfc, N.ipLink]),
  sections: [
    text(
      'hook',
      'В прошлом уроке два пода одного узла сразу увидели друг друга через мост. Теперь под `pod-a` на одном узле хочет поговорить с `pod-c` на другом. Пакет с адресом `10.244.2.2` доходит до моста своего узла, и дальше узел должен решить, куда его отправить. Сеть, которая соединяет узлы, знает только адреса самих узлов, а об адресах подов не знает ничего.',
      'In the previous lesson two pods on one node saw each other through the bridge right away. Now pod `pod-a` on one node wants to talk to `pod-c` on another. The packet addressed to `10.244.2.2` reaches its node’s bridge, and from there the node has to decide where to send it. The network joining the nodes knows only the nodes’ own addresses and nothing about pod addresses.',
      'hook',
    ),
    text(
      'idea',
      'Представьте почту между двумя домами. Квартиры дома 1 имеют номера `10.244.1.x`, квартиры дома 2 — `10.244.2.x`, и в каждом доме своё почтовое отделение. Письмо из квартиры дома 1 в квартиру дома 2 можно доставить двумя способами.\n\nПервый способ — научить отделения: «письма в квартиры `10.244.2.x` относить в дом 2». Тогда письмо идёт по улице как есть, с номерами квартир на конверте. Так работает [[deep.host-gw|маршрутизация между узлами]], и она возможна, только если дома стоят на одной улице или городская почта тоже знает номера квартир.\n\nВторой способ — вложить письмо в новый конверт с адресом «дом 1 → дом 2». Городская почта видит только этот внешний конверт, а отделение дома 2 вскрывает его и разносит письмо, которое внутри не изменилось. Так работает [[deep.vxlan|VXLAN]]. У второго способа есть цена: внешний конверт занимает место, и самое большое письмо приходится делать меньше. Наибольший размер пакета называют [[deep.mtu|MTU]].',
      'Picture the post between two buildings. The flats of building 1 have numbers `10.244.1.x`, the flats of building 2 `10.244.2.x`, and each building has its own post office. A letter from a flat in building 1 to a flat in building 2 can be delivered in two ways.\n\nThe first way is to teach the post offices: “letters for flats `10.244.2.x` go to building 2”. Then the letter travels down the street as it is, with the flat numbers on the envelope. That is how [[deep.host-gw|routing between nodes]] works, and it is possible only if the buildings stand on one street or the city post also knows the flat numbers.\n\nThe second way is to put the letter into a new envelope addressed “building 1 → building 2”. The city post sees only this outer envelope, and the post office of building 2 opens it and delivers the letter inside, unchanged. That is how [[deep.vxlan|VXLAN]] works. The second way has a price: the outer envelope takes room, and the largest letter has to be made smaller. The largest packet size is called the [[deep.mtu|MTU]].',
    ),
    figure(
      'fig-lab',
      `
        коммутатор lan
     ┌────────┴─────────┐
 eth0 192.168.56.11   eth0 192.168.56.12
 ┌──────node1───────┐ ┌──────node2───────┐
 │ cni0 10.244.1.1  │ │ cni0 10.244.2.1  │
 │ pod-a 10.244.1.2 │ │ pod-c 10.244.2.2 │
 │ pod-b 10.244.1.3 │ │                  │
 └──────────────────┘ └──────────────────┘`,
      `
        switch lan
     ┌────────┴─────────┐
 eth0 192.168.56.11   eth0 192.168.56.12
 ┌──────node1───────┐ ┌──────node2───────┐
 │ cni0 10.244.1.1  │ │ cni0 10.244.2.1  │
 │ pod-a 10.244.1.2 │ │ pod-c 10.244.2.2 │
 │ pod-b 10.244.1.3 │ │                  │
 └──────────────────┘ └──────────────────┘`,
    ),
    text(
      'lab',
      'Два настоящих узла в браузере не поместятся, поэтому на машине урока каждый узел — сетевое пространство имён. Для сети этого достаточно: у пространства свои интерфейсы, свой адрес, своя таблица маршрутов и свои правила, то есть всё, чем один узел отличается от другого. Команда `ip -n node1 …` выполняется на узле `node1`, а `ip netns exec pod-a …` — внутри пода.',
      'Two real nodes will not fit into a browser, so on the lesson’s machine each node is a network namespace. For the network that is enough: a namespace has its own interfaces, its own address, its own routing table and its own rules, everything that sets one node apart from another. The command `ip -n node1 …` runs on node `node1`, and `ip netns exec pod-a …` inside a pod.',
    ),
    step('try-lost', NODES_LAB, ['look', 'lost'], { intro: INTRO }),
    text(
      'routes',
      'Научим отделения. На `node1` нужна строка «подсеть `10.244.2.0/24` — через узел `192.168.56.12`», а на `node2` обратная: ответу тоже надо вернуться. Подсети узлов не пересекаются, поэтому на каждый соседний узел хватает одной строки. Во flannel такой режим называется `host-gw`, и строки прописывает его программа на каждом узле, когда узнаёт из API о новом узле и его podCIDR.',
      'Let’s teach the post offices. `node1` needs a line “subnet `10.244.2.0/24` is reached through node `192.168.56.12`”, and `node2` the reverse one: the reply has to get back too. The nodes’ subnets do not overlap, so one line per neighbouring node is enough. In flannel this mode is called `host-gw`, and its program on every node adds the lines when it learns from the API about a new node and its podCIDR.',
    ),
    step('try-routes', NODES_LAB, ['routes', 'wire']),
    quiz('quiz-subnets', 'deep.q.m05-hostgw-subnets'),
    text(
      'vxlan',
      'В облаке узлы часто стоят в разных подсетях, а сеть облака отбрасывает пакеты с незнакомыми адресами. Тогда выручает туннель. В Linux это интерфейс типа `vxlan`: всё, что ядро отправляет в него, оно заворачивает в пакет UDP на порт 4789 соседнего узла и помечает номером сети (VNI), чтобы по одному проводу могли работать несколько таких сетей. На другом конце такой же интерфейс с тем же номером снимает обёртку. Туннелю дают свои адреса, и маршрут к подсети соседа теперь ведёт через туннель, а не через узел.',
      'In a cloud the nodes often sit in different subnets, and the cloud’s network drops packets with unknown addresses. Then a tunnel helps. In Linux it is an interface of type `vxlan`: whatever the kernel sends into it gets wrapped into a UDP packet to port 4789 of the neighbouring node and marked with a VXLAN network identifier (VNI), so that several such networks can share one wire. At the other end the same kind of interface with the same number removes the wrapping. The tunnel gets its own addresses, and the route to the neighbour’s subnet now leads through the tunnel instead of through the node.',
    ),
    step('try-vxlan', NODES_LAB, ['vxlan', 'capsule']),
    ...podNetwork(
      'look',
      {
        ru: 'Схема ниже сводит оба способа на одну картинку. В ней кластер k3s, поэтому адреса подов начинаются с `10.42`, узлы называются `worker-1` и `worker-2`, а туннель flannel по традиции использует порт 8472 вместо 4789, но устроено всё так же, как на машине урока. Начните с пакета от пода A к поду C способом маршрута, затем переключитесь на конверт VXLAN и сравните, что написано на карточке пакета, пока он идёт между узлами. Потом включите переключатель «узлы в разных подсетях» и посмотрите, какой из способов это выдержит.',
        en: 'The diagram below puts both ways into one picture. It shows a k3s cluster, so pod addresses start with `10.42`, the nodes are called `worker-1` and `worker-2`, and flannel’s tunnel traditionally uses port 8472 instead of 4789, but everything works as on the lesson’s machine. Start with a packet from pod A to pod C by route, then switch to the VXLAN envelope and compare what the packet’s card says while it travels between the nodes. Then turn on “nodes in different subnets” and see which of the two ways survives it.',
      },
      {
        ru: 'Кнопка ▶ ведёт пакет по одному участку пути; подсвечен участник, через которого он сейчас проходит, а карточка на линии показывает адреса. В «Параметрах» выберите способ доставки и включите разные подсети. Ручка MTU показывает, сколько байт съедает обёртка. Переключатели «Сломать» убирают маршрут или закрывают порт туннеля.',
        en: 'The ▶ button moves the packet one hop; the participant it passes is highlighted, and the card on the line shows the addresses. In “Parameters” choose the delivery mode and turn on different subnets. The MTU knob shows how many bytes the wrapping eats. The “Break it” switches remove the route or close the tunnel port.',
      },
      { target: 'other', mode: 'host-gw' },
    ),
    text(
      'mtu',
      'Теперь цена конверта. Обычная сеть Ethernet пропускает пакеты до 1500 байт. Обёртка VXLAN добавляет к каждому пакету пода 50 байт: внешний заголовок IP (20 байт), заголовок UDP (8), заголовок VXLAN (8) и заголовок Ethernet самого пода (14), который теперь лежит внутри конверта. Поэтому ядро само поставило туннелю MTU 1450, а у интерфейса пода по-прежнему MTU 1500, и под отправляет пакеты по 1500 байт. Маленькие пакеты, вроде ping по умолчанию, это не задевает. Большие пакеты соединений TCP отправляются с запретом дробления (флаг DF): TCP хочет сам узнать наибольший размер пакета на пути и не делить пакеты по дороге. Такой пакет узел не может отправить в туннель и отвечает поду сообщением ICMP «нужно дробление», после которого под уменьшает пакеты.\n\nНа машине урока это сообщение доходит, потому что узкое место стоит на своём же узле. В жизни оно часто теряется: его режут межсетевые экраны и группы безопасности облака, а узкое место бывает не на своём узле, а дальше по пути. Тогда соединение устанавливается, маленькие запросы проходят, а первый большой ответ зависает. Поэтому плагин, который строит туннель, сразу даёт подам MTU на 50 байт меньше.',
      'Now the price of the envelope. An ordinary Ethernet network passes packets of up to 1500 bytes. The VXLAN wrapping adds 50 bytes to every pod packet: the outer IP header (20 bytes), the UDP header (8), the VXLAN header (8) and the pod’s own Ethernet header (14), which now travels inside the envelope. So the kernel itself gave the tunnel an MTU of 1450, while the pod’s interface still thinks it may send 1500 bytes. Small packets, such as a default ping, are not affected. Large TCP packets are sent with the Don’t Fragment flag (DF): TCP wants to find the largest packet size on the path itself rather than have packets split on the way. The node cannot send such a packet into the tunnel and answers the pod with the ICMP message “fragmentation needed”, after which the pod makes its packets smaller.\n\nOn the lesson’s machine this message arrives, because the bottleneck is on the pod’s own node. In real networks it often gets lost: firewalls and cloud security groups drop it, and the bottleneck may sit further along the path rather than on the pod’s node. Then the connection opens, small requests pass, and the first large reply hangs. That is why a plugin that builds a tunnel gives pods an MTU 50 bytes smaller right away.',
    ),
    step('try-mtu', NODES_LAB, ['mtu']),
    quiz('quiz-mtu', 'deep.q.m05-mtu'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Пакет пода к поду на другом узле уходит по одному из двух путей. Маршрут через соседний узел оставляет на пакете адреса подов и требует, чтобы сеть между узлами их пропускала. Туннель VXLAN заворачивает пакет пода в пакет UDP между узлами, и сеть видит только адреса узлов. Обёртка занимает 50 байт, поэтому MTU пода при VXLAN должен быть на 50 байт меньше MTU сети узлов.',
        'A pod’s packet to a pod on another node takes one of two paths. A route through the neighbouring node keeps the pod addresses on the packet and needs the network between the nodes to pass them. A VXLAN tunnel wraps the pod’s packet into a UDP packet between the nodes, and the network sees only node addresses. The wrapping takes 50 bytes, so with VXLAN the pod’s MTU must be 50 bytes smaller than the node network’s.',
      ),
    },
  ],
};
