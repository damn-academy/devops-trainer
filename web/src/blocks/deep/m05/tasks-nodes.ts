// Tasks of the lesson «Поды на разных узлах: маршруты, VXLAN и MTU»
// (deep.node-routes · try). One lab-deep machine holds two "nodes" as
// network namespaces node1 (192.168.56.11, pods 10.244.1.0/24) and node2
// (192.168.56.12, pods 10.244.2.0/24) on the switch `lan`; pod-a and pod-b
// run on node1, pod-c on node2, started by the plugin of the first lesson.
// The learner first routes between the nodes, then replaces the routes by a
// VXLAN tunnel and meets the MTU.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, hostMachine, ok, tag, type DeepGoal } from '../lab';
import { NODES_SETUP } from './cni';

const STATE = [
  `echo "@r1 $(ip -n node1 route 2>/dev/null | tr '\\n' ';')"`,
  `echo "@r2 $(ip -n node2 route 2>/dev/null | tr '\\n' ';')"`,
  `echo "@x1 $(ip -n node1 -d -o link show vxlan0 2>/dev/null)"`,
  `echo "@x2 $(ip -n node2 -d -o link show vxlan0 2>/dev/null)"`,
  `echo "@mtu $(ip -n pod-a -o link show eth0 2>/dev/null | sed -n 's/.* mtu \\([0-9]*\\) .*/\\1/p')"`,
].join('\n');

const s = (f: Facts, t: string) => tag(f, 'nodes', t);
const viaNode = (f: Facts) => /10\.244\.2\.0\/24 via 192\.168\.56\.12/.test(s(f, 'r1')) && /10\.244\.1\.0\/24 via 192\.168\.56\.11/.test(s(f, 'r2'));
const vxlan = (f: Facts, n: 1 | 2) => /vxlan id 42 /.test(s(f, `x${n}`)) && /dstport 4789/.test(s(f, `x${n}`));
const viaTunnel = (f: Facts) => /10\.244\.2\.0\/24 via \S+ dev vxlan0/.test(s(f, 'r1')) && /10\.244\.1\.0\/24 via \S+ dev vxlan0/.test(s(f, 'r2'));

/** The four commands that build the tunnel on one node. */
export const tunnel = (n: 1 | 2): string => {
  const [me, peer, mine, theirs] = n === 1 ? ['1', '2', '1', '2'] : ['2', '1', '2', '1'];
  return [
    `ip -n node${me} link add vxlan0 type vxlan id 42 dstport 4789 remote 192.168.56.1${peer} dev eth0`,
    `ip -n node${me} addr add 172.16.0.${mine}/24 dev vxlan0`,
    `ip -n node${me} link set vxlan0 up`,
    `ip -n node${me} route add 10.244.${theirs}.0/24 via 172.16.0.${theirs} dev vxlan0`,
  ].join(' && ');
};

export const NODES_TASKS: DeepGoal[] = [
  {
    id: 'look',
    prompt: bi(
      'Посмотрите таблицу маршрутов узла `node1`. Каким узлам и подам она знает дорогу?',
      'Look at the routing table of node `node1`. Which nodes and pods does it know the way to?',
    ),
    term: true,
    check: { when: (f) => anyOut(f, /10\.244\.1\.0\/24 dev cni0/) && anyOut(f, /192\.168\.56\.0\/24 dev eth0/) },
    chips: 'ip -n node1 route',
    explain: bi(
      'Узел `node1` знает две сети: свои поды за мостом `cni0` и соседние узлы за `eth0`. О подах `10.244.2.0/24` он не знает ничего, и маршрута по умолчанию у него нет.',
      'Node `node1` knows two networks: its own pods behind the bridge `cni0` and the neighbouring nodes behind `eth0`. It knows nothing about the pods `10.244.2.0/24`, and it has no default route.',
    ),
  },
  {
    id: 'lost',
    prompt: bi(
      'Отправьте ping из `pod-a` в `pod-c` на втором узле (`10.244.2.2`). Кто ответил и что он сказал?',
      'Send a ping from `pod-a` to `pod-c` on the second node (`10.244.2.2`). Who answered, and what did it say?',
    ),
    term: true,
    check: { when: (f) => anyOut(f, /From 10\.244\.1\.1 .*Destination Net Unreachable/) },
    chips: 'ip netns exec pod-a ping -c 2 10.244.2.2',
    explain: bi(
      'Ответил мост `10.244.1.1`, то есть сам узел `node1`: пакет дошёл до него по маршруту по умолчанию пода, а дальше узлу некуда его отправить, и он вернул сообщение «сеть недостижима».',
      'The bridge `10.244.1.1` answered, that is, node `node1` itself: the packet reached it along the pod’s default route, and from there the node has nowhere to send it, so it sent back “network unreachable”.',
    ),
  },
  {
    id: 'routes',
    prompt: bi(
      'Объясните узлам дорогу друг к другу: на `node1` пропишите, что поды `10.244.2.0/24` доступны через узел `192.168.56.12`, а на `node2` — обратный маршрут к подам `node1`. Проверьте ping из `pod-a` в `pod-c`.',
      'Give each node a route to the other’s pods: on `node1` add a route saying the pods `10.244.2.0/24` are reached through node `192.168.56.12`, and on `node2` the route back to `node1`’s pods. Check the ping from `pod-a` to `pod-c`.',
    ),
    reads: ['nodes', 'ac'],
    check: {
      when: (f) => viaNode(f) && ok(f, 'ac'),
      fail: [
        { if: (f) => /10\.244\.2\.0\/24 via 192\.168\.56\.12/.test(s(f, 'r1')) && !/10\.244\.1\.0\/24 via/.test(s(f, 'r2')), say: bi('Запрос теперь доходит до `pod-c`, но ответу не по чему вернуться: на `node2` нет маршрута к подам `10.244.1.0/24`.', 'The request now reaches `pod-c`, but the reply has no way back: `node2` has no route to the pods `10.244.1.0/24`.') },
      ],
    },
    chips: 'ip -n node1 route add 10.244.2.0/24 via 192.168.56.12',
    hints: { H2: bi('`ip -n node1 route add 10.244.2.0/24 via 192.168.56.12 && ip -n node2 route add 10.244.1.0/24 via 192.168.56.11`', '`ip -n node1 route add 10.244.2.0/24 via 192.168.56.12 && ip -n node2 route add 10.244.1.0/24 via 192.168.56.11`') },
    explain: bi(
      'Каждому узлу хватило одной строки на соседа, потому что подсети подов на узлах не пересекаются. Маршрут нужен в обе стороны: запрос идёт по маршруту `node1`, а ответ возвращается по маршруту `node2`.',
      'Each node needed one line per neighbour, because the pod subnets of the nodes do not overlap. The route is needed both ways: the request follows `node1`’s route, and the reply comes back along `node2`’s.',
    ),
  },
  {
    id: 'wire',
    prompt: bi(
      'Запишите пакеты на проводе между узлами командой `tcpdump`, пока идёт ping: какие адреса стоят на пакетах в сети узлов?',
      'Capture the packets on the wire between the nodes with `tcpdump` while a ping runs: which addresses are on the packets on the node network?',
    ),
    term: true,
    check: { when: (f) => anyOut(f, /IP 10\.244\.1\.2 > 10\.244\.2\.2: ICMP echo request/) },
    chips: 'ip netns exec pod-a ping -c 3 10.244.2.2 >/dev/null & ip netns exec node1 tcpdump -ni eth0 -c 2 icmp',
    explain: bi(
      'В сети узлов едут пакеты с адресами самих подов, `10.244.1.2` и `10.244.2.2`, и никто их не подменяет. Это и есть обещание сетевой модели, а платит за него сеть: каждый маршрутизатор между узлами должен знать подсети подов.',
      'The packets on the node network carry the pods’ own addresses, `10.244.1.2` and `10.244.2.2`, and nobody rewrites them. That is the network model’s promise, and the network pays for it: every router between the nodes has to know the pod subnets.',
    ),
  },
  {
    id: 'vxlan',
    prompt: bi(
      'Замените маршруты туннелем. Удалите оба маршрута через узлы, затем на каждом узле создайте интерфейс VXLAN `vxlan0` с номером сети 42 и портом 4789 к соседнему узлу, дайте ему адрес туннеля (`172.16.0.1/24` на `node1`, `172.16.0.2/24` на `node2`) и пустите подсеть подов соседа через туннель. Проверьте ping из `pod-a` в `pod-c`.',
      'Replace the routes with a tunnel. Delete both routes through the nodes, then on each node create a VXLAN interface `vxlan0` with VNI 42 and port 4789 towards the other node, give it a tunnel address (`172.16.0.1/24` on `node1`, `172.16.0.2/24` on `node2`) and send the neighbour’s pod subnet through the tunnel. Check the ping from `pod-a` to `pod-c`.',
    ),
    reads: ['nodes', 'ac'],
    check: {
      when: (f) => vxlan(f, 1) && vxlan(f, 2) && viaTunnel(f) && ok(f, 'ac'),
      fail: [
        { if: (f) => viaNode(f) || /10\.244\.2\.0\/24 via 192\.168\.56\.12/.test(s(f, 'r1')), say: bi('Маршрут через узел ещё на месте: удалите его командой `ip -n node1 route del 10.244.2.0/24` (и такой же на `node2`).', 'The route through the node is still there: delete it with `ip -n node1 route del 10.244.2.0/24` (and the same on `node2`).') },
        { if: (f) => !vxlan(f, 1) || !vxlan(f, 2), say: bi('Интерфейс `vxlan0` с номером 42 и портом 4789 есть не на обоих узлах.', 'The interface `vxlan0` with VNI 42 and port 4789 is not on both nodes.') },
      ],
    },
    hints: {
      H1: bi('На каждом узле четыре команды: `ip link add … type vxlan`, `ip addr add`, `ip link set … up`, `ip route add … dev vxlan0`.', 'Four commands on each node: `ip link add … type vxlan`, `ip addr add`, `ip link set … up`, `ip route add … dev vxlan0`.'),
      H2: bi(`\`${tunnel(1)}\`, и то же для \`node2\`: \`${tunnel(2)}\``, `\`${tunnel(1)}\`, and the same for \`node2\`: \`${tunnel(2)}\``),
    },
    chips: 'ip -n node1 route del 10.244.2.0/24; ip -n node2 route del 10.244.1.0/24',
    explain: bi(
      'Маршрут к подсети соседа теперь ведёт в интерфейс `vxlan0`, а не на адрес узла. Всё, что ядро отправляет в этот интерфейс, оно заворачивает в пакет UDP к соседнему узлу, поэтому сеть между узлами больше не обязана знать подсети подов.',
      'The route to the neighbour’s subnet now leads into the interface `vxlan0` instead of to the node’s address. Whatever the kernel sends into that interface it wraps into a UDP packet to the neighbouring node, so the network between the nodes no longer has to know the pod subnets.',
    ),
  },
  {
    id: 'capsule',
    prompt: bi(
      'Снова запишите пакеты на проводе между узлами командой `tcpdump`, пока идёт ping, теперь пакеты UDP на порт 4789. Какие адреса стоят снаружи и какие внутри?',
      'Capture the packets on the wire between the nodes with `tcpdump` again while a ping runs, this time UDP packets to port 4789. Which addresses are outside, and which inside?',
    ),
    term: true,
    check: { when: (f) => anyOut(f, /192\.168\.56\.1[12]\.\d+ > 192\.168\.56\.1[12]\.4789: VXLAN.*vni 42/) && anyOut(f, /IP 10\.244\.[12]\.2 > 10\.244\.[12]\.2: ICMP/) },
    chips: 'ip netns exec pod-a ping -c 3 10.244.2.2 >/dev/null & ip netns exec node1 tcpdump -ni eth0 -c 2 udp port 4789',
    explain: bi(
      'Снаружи пакет адресован узлу `192.168.56.12` на порт 4789 и помечен номером сети 42, а внутри лежит прежний пакет `10.244.1.2 > 10.244.2.2`. Сеть между узлами видит только внешний конверт.',
      'Outside, the packet is addressed to node `192.168.56.12` on port 4789 and marked with VNI 42, and inside lies the same packet `10.244.1.2 > 10.244.2.2`. The network between the nodes sees only the outer envelope.',
    ),
  },
  {
    id: 'mtu',
    prompt: bi(
      'Отправьте из `pod-a` в `pod-c` ping размером 1472 байта с запретом дробления (`-M do -s 1472`): вместе с заголовками это пакет в 1500 байт. Что ответил узел? Затем уменьшите MTU интерфейса `eth0` в `pod-a` так, чтобы пакеты пода помещались в туннель, и убедитесь, что ping размером 1422 байта проходит.',
      'Send a ping of 1472 bytes from `pod-a` to `pod-c` with the Don’t Fragment (DF) bit set (`-M do -s 1472`): with the headers that is a 1500-byte packet. What did the node answer? Then lower the MTU of the interface `eth0` in `pod-a` so that the pod’s packets fit into the tunnel, and make sure a ping of 1422 bytes passes.',
    ),
    reads: ['nodes', 'big'],
    term: true,
    check: {
      when: (f) => anyOut(f, /Frag needed and DF set \(mtu = 1450\)/) && s(f, 'mtu') === '1450' && ok(f, 'big'),
      fail: [
        { if: (f) => !anyOut(f, /Frag needed and DF set/), say: bi('Сначала посмотрите, что ответит узел на пакет в 1500 байт: `ip netns exec pod-a ping -c 1 -M do -s 1472 10.244.2.2`.', 'First see what the node answers to a 1500-byte packet: `ip netns exec pod-a ping -c 1 -M do -s 1472 10.244.2.2`.') },
        { if: (f) => s(f, 'mtu') !== '1450', say: bi('MTU интерфейса `eth0` в `pod-a` пока не равен 1450, размеру туннеля.', 'The MTU of `eth0` in `pod-a` is not yet 1450, the size of the tunnel.') },
      ],
    },
    chips: 'ip netns exec pod-a ping -c 1 -M do -s 1472 10.244.2.2',
    hints: { H2: bi('`ip -n pod-a link set eth0 mtu 1450`, затем `ip netns exec pod-a ping -c 1 -M do -s 1422 10.244.2.2`.', '`ip -n pod-a link set eth0 mtu 1450`, then `ip netns exec pod-a ping -c 1 -M do -s 1422 10.244.2.2`.') },
    explain: bi(
      'Узел `node1` ответил «нужно дробление, а оно запрещено, MTU 1450»: туннель забирает 50 байт на внешние заголовки IP, UDP и VXLAN и на заголовок Ethernet пода внутри. Пока под думает, что может отправлять 1500 байт, такие пакеты теряются, а маленькие проходят. Поэтому плагин, который строит VXLAN, сразу ставит подам MTU на 50 байт меньше, чем у сети узлов.',
      'Node `node1` answered “fragmentation needed and forbidden, MTU 1450”: the tunnel takes 50 bytes for the outer IP, UDP and VXLAN headers and the pod’s Ethernet header inside. While the pod thinks it may send 1500 bytes, such packets are lost and small ones pass. That is why a plugin that builds VXLAN gives pods an MTU 50 bytes smaller than the node network’s right away.',
    ),
  },
];

export const NODES_PROBES = [
  { id: 'nodes', on: 'host', cmd: STATE },
  { id: 'ac', on: 'host', cmd: 'ip netns exec pod-a ping -c1 -W2 10.244.2.2' },
  { id: 'big', on: 'host', cmd: 'ip netns exec pod-a ping -c1 -W2 -M do -s 1422 10.244.2.2' },
];

export const NODES_LAB = deepLab({
  id: 'm05-nodes',
  machines: [hostMachine(bi('два узла кластера в одной машине', 'two cluster nodes in one machine'), NODES_SETUP)],
  probes: NODES_PROBES,
  tasks: NODES_TASKS,
});

