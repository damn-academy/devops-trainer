// Words of deep.d.netns. Russian card texts marked `src` are quoted from the
// lead's entities.ru.md or lesson text; everything else in Russian is the
// builder's draft.
import type { ItemText } from './engine/types';

const VETH = 'Пара veth';
const BR = 'Мост';
const ROUTE = 'Маршрут по умолчанию и ip_forward';
const NAT = 'NAT, MASQUERADE и conntrack';

const nsText = (n: 'red' | 'blue', addr: string): Record<string, ItemText> => ({
  [n]: {
    label: `netns ${n}`,
    sub: `ip netns add ${n}`,
    src: 'Восемь видов пространств имён',
    what: { ru: 'NET отделяет весь сетевой стек: интерфейсы, адреса, маршруты, правила межсетевого экрана, таблицу отслеживания соединений, открытые порты. Новое сетевое пространство пустое, в нём есть только выключенный интерфейс `lo`.', en: 'NET separates the whole network stack: interfaces, addresses, routes, firewall rules, the connection tracking table, open ports. A new network namespace is empty: it has only the `lo` interface, and it is down.' },
    who: { ru: `Команда ip netns add ${n} создаёт пространство и привязывает его к файлу /run/netns/${n}, поэтому оно живёт без процессов.`, en: `ip netns add ${n} creates the namespace and binds it to /run/netns/${n}, so it lives without processes.` },
    see: [`ip netns list`, `ip -netns ${n} -brief addr`],
  },
  [`${n}.lo`]: {
    label: 'lo',
    sub: '127.0.0.1',
    what: { ru: 'Интерфейс обратной связи. В новом пространстве он есть сразу, но выключен; пока его не включат, процессы внутри не достучатся даже до 127.0.0.1.', en: 'The loopback interface. A new namespace has it from the start, but down; until it is up, processes inside cannot reach even 127.0.0.1.' },
    who: { ru: `Ядро при создании пространства; включаете его вы командой ip -n ${n} link set lo up.`, en: `The kernel creates it with the namespace; you bring it up with ip -n ${n} link set lo up.` },
    see: [`ip -n ${n} link show lo`],
  },
  [`${n}.veth`]: {
    label: `veth-${n}`,
    sub: `${addr}/24`,
    src: VETH,
    what: { ru: 'Пара veth — это два виртуальных сетевых интерфейса, соединённых между собой как два конца кабеля: пакет, отправленный в один конец, выходит из другого. Один конец переносят в сетевое пространство контейнера, обычно переименовывая в `eth0`, второй остаётся на хосте под именем вроде `veth3f2a`.', en: 'A veth pair is two virtual network interfaces joined like the two ends of a cable: a packet sent into one end comes out of the other. One end is moved into the container’s network namespace, usually renamed `eth0`; the other stays on the host under a name like `veth3f2a`.' },
    who: { ru: `Вы: ip link add veth-${n} type veth peer name veth-${n}-br, затем ip link set veth-${n} netns ${n}.`, en: `You: ip link add veth-${n} type veth peer name veth-${n}-br, then ip link set veth-${n} netns ${n}.` },
    see: [`ip -n ${n} -d link show veth-${n}`, `ip -n ${n} addr show veth-${n}`],
  },
  [`${n}.def`]: {
    label: 'default via 10.200.0.1',
    src: ROUTE,
    what: { ru: 'Маршрут по умолчанию — это строка в таблице маршрутов: «всё, для чего нет более точного маршрута, отправлять через такой-то шлюз». У контейнера это обычно адрес моста. Без него контейнер достаёт только до своей подсети.', en: 'The default route is a line in the routing table: “send everything without a more specific route through this gateway”. For a container it is usually the bridge address. Without it the container reaches only its own subnet.' },
    who: { ru: `Вы: ip -n ${n} route add default via 10.200.0.1.`, en: `You: ip -n ${n} route add default via 10.200.0.1.` },
    see: [`ip -n ${n} route`],
  },
  [`${n}.link`]: {
    label: `10.200.0.0/24 dev veth-${n}`,
    what: { ru: 'Маршрут к своей подсети. Ядро добавляет его само, когда интерфейсу дают адрес с маской /24, и по нему соседи по мосту достижимы напрямую, без шлюза.', en: 'The route to the local subnet. The kernel adds it by itself when the interface gets an address with a /24 mask, and through it neighbours on the bridge are reached directly, without a gateway.' },
    who: { ru: 'Ядро при назначении адреса.', en: 'The kernel, when the address is assigned.' },
    see: [`ip -n ${n} route`],
  },
  [`${n}.br`]: { label: `veth-${n}-br`, sub: { ru: 'конец на хосте', en: 'host end' }, cardOf: `${n}.veth` },
  [`${n}.pair`]: { label: { ru: 'пара veth', en: 'veth pair' }, cardOf: `${n}.veth` },
  [`${n}.port`]: { label: { ru: 'порт моста', en: 'bridge port' }, cardOf: 'br' },
});

export const text: Record<string, ItemText> = {
  ...nsText('red', '10.200.0.2'),
  ...nsText('blue', '10.200.0.3'),
  host: {
    label: { ru: 'netns хоста', en: 'host netns' },
    sub: { ru: 'одно на машину, создано при загрузке', en: 'one per machine, created at boot' },
    what: { ru: 'Сетевое пространство имён, в котором работают процессы хоста. В нём настоящий внешний интерфейс, мост, вторые концы пар veth, таблица маршрутов хоста и правила iptables.', en: 'The network namespace host processes run in. It holds the real external interface, the bridge, the host ends of the veth pairs, the host routing table and the iptables rules.' },
    who: { ru: 'Ядро при загрузке.', en: 'The kernel at boot.' },
    see: ['ip -brief link', 'readlink /proc/1/ns/net'],
  },
  br: {
    label: 'br-lab',
    sub: 'bridge\n10.200.0.1/24',
    src: BR,
    what: { ru: 'Мост — это виртуальный коммутатор внутри ядра. К нему подключают концы пар veth со стороны хоста, и контейнеры оказываются в одном сегменте сети, как компьютеры, подключённые к одному коммутатору. Мост сам может иметь адрес, например `10.200.0.1/24`; тогда он служит шлюзом для контейнеров.', en: 'A bridge is a virtual switch inside the kernel. The host ends of veth pairs are attached to it, and the containers end up in one network segment, like computers plugged into one switch. The bridge can have an address of its own, such as `10.200.0.1/24`; then it serves as the containers’ gateway.' },
    who: { ru: 'Вы: ip link add br-lab type bridge, ip addr add 10.200.0.1/24 dev br-lab, ip link set br-lab up.', en: 'You: ip link add br-lab type bridge, ip addr add 10.200.0.1/24 dev br-lab, ip link set br-lab up.' },
    see: ['bridge link', 'ip -d link show br-lab', 'ip addr show br-lab'],
  },
  routes: {
    label: { ru: 'Маршруты хоста', en: 'Host routes' },
    sub: '10.200.0.0/24 dev br-lab\ndefault via 203.0.113.1',
    src: 'text-3.ru.md, урок 6, раздел route',
    what: { ru: 'Дальше пакет попадает в сетевой стек хоста, и хост решает, что с ним делать. Пакет для сети 10.200.0.0/24 уходит обратно в мост, а всё остальное — через внешний интерфейс к шлюзу.', en: 'Next the packet enters the host’s network stack, and the host decides what to do with it. A packet for 10.200.0.0/24 goes back into the bridge; everything else goes out through the external interface to the gateway.' },
    who: { ru: 'Строку для 10.200.0.0/24 ядро добавило само, когда мосту дали адрес; маршрут по умолчанию настроен при установке машины.', en: 'The kernel added the 10.200.0.0/24 line itself when the bridge got its address; the default route was set up with the machine.' },
    see: ['ip route', 'ip route get 1.1.1.1 from 10.200.0.2 iif br-lab'],
  },
  ipf: {
    label: 'ip_forward = 1',
    src: ROUTE,
    what: { ru: 'Чтобы хост пересылал пакеты из одного интерфейса в другой, например от моста к внешнему интерфейсу, в ядре должна быть включена пересылка: файл `/proc/sys/net/ipv4/ip_forward` со значением 1. По умолчанию Linux пакеты чужих машин не пересылает, и это частая причина того, что контейнер видит шлюз, но не видит ничего дальше.', en: 'For the host to pass packets from one interface to another, say from the bridge to the external interface, forwarding must be on in the kernel: the file `/proc/sys/net/ipv4/ip_forward` set to 1. By default Linux does not forward other machines’ packets, and this is a common reason why a container sees its gateway and nothing beyond it.' },
    who: { ru: 'Вы: sysctl -w net.ipv4.ip_forward=1. Docker включает пересылку сам при запуске.', en: 'You: sysctl -w net.ipv4.ip_forward=1. Docker turns it on itself when it starts.' },
    see: ['cat /proc/sys/net/ipv4/ip_forward'],
  },
  fwd: {
    label: 'filter FORWARD',
    sub: 'ACCEPT -i br-lab',
    src: 'text-3.ru.md, урок 6, раздел route',
    what: { ru: 'Пересылаемые пакеты проходят цепочку FORWARD межсетевого экрана iptables, и если в ней стоит запрещающее правило, пакет дальше не пойдёт. Docker, например, при установке ставит политику этой цепочки в DROP и сам добавляет разрешения для своих мостов.', en: 'Forwarded packets pass the FORWARD chain of the iptables firewall, and if it holds a rule that forbids them, the packet goes no further. Docker, for example, sets this chain’s policy to DROP on install and adds permissions for its own bridges.' },
    who: { ru: 'Политику и правила задаёт администратор или Docker; в уроке политика ACCEPT.', en: 'An administrator or Docker sets the policy and rules; in the lesson the policy is ACCEPT.' },
    see: ['iptables -L FORWARD -v -n'],
  },
  post: {
    label: 'nat POSTROUTING',
    sub: '-s 10.200.0.0/24\n-j MASQUERADE',
    src: NAT,
    what: { ru: 'NAT — подмена адресов в пакете. Адреса контейнеров частные, и чужие маршрутизаторы не знают, куда возвращать на них ответы. Поэтому на выходе из хоста адрес отправителя заменяют адресом хоста; это делает правило `MASQUERADE` в цепочке `POSTROUTING` таблицы `nat`.', en: 'NAT rewrites addresses in a packet. Container addresses are private, and other routers do not know where to send replies to them. So on the way out of the host the sender address is replaced with the host’s; the `MASQUERADE` rule in the `POSTROUTING` chain of the `nat` table does it.' },
    who: { ru: 'Вы: iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE. Docker добавляет такое же правило для docker0.', en: 'You: iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE. Docker adds the same rule for docker0.' },
    see: ['iptables -t nat -L POSTROUTING -v -n'],
  },
  ct: {
    label: 'conntrack',
    sub: '10.200.0.2 → 203.0.113.10',
    src: NAT,
    what: { ru: 'Чтобы ответ вернулся тому контейнеру, который спрашивал, ядро запоминает каждую подмену в таблице отслеживания соединений (conntrack). Когда приходит ответ, ядро находит запись и возвращает в пакет исходный адрес. Таблицу показывает `conntrack -L`; в ней видно и исходный адрес контейнера, и адрес, под которым пакет ушёл.', en: 'So that the reply returns to the container that asked, the kernel records every rewrite in the connection tracking table (conntrack). When the reply arrives, the kernel finds the entry and puts the original address back into the packet. `conntrack -L` shows the table, with both the container’s original address and the address the packet left with.' },
    who: { ru: 'Ядро, модуль nf_conntrack, для каждого нового соединения.', en: 'The kernel, module nf_conntrack, for every new connection.' },
    see: ['conntrack -L', 'conntrack -L -s 10.200.0.2'],
  },
  eth0: {
    label: 'eth0',
    sub: '203.0.113.10/24',
    what: { ru: 'Внешний интерфейс хоста. Через него пакеты контейнеров уходят наружу уже с адресом хоста в поле отправителя, и через него же возвращаются ответы.', en: 'The host’s external interface. Container packets leave through it with the host address as the sender, and replies come back through it.' },
    who: { ru: 'Сетевая карта машины; адрес выдан при её настройке.', en: 'The machine’s network card; the address was given when the machine was set up.' },
    see: ['ip addr show eth0', 'tcpdump -n -i eth0 icmp'],
  },
  ext: {
    label: { ru: 'Внешняя сеть', en: 'Outside network' },
    sub: 'gw 203.0.113.1',
    what: { ru: 'Всё, что за внешним интерфейсом хоста: шлюз и серверы. Они видят только адрес хоста и отвечают на него.', en: 'Everything beyond the host’s external interface: the gateway and servers. They see only the host address and reply to it.' },
    who: { ru: 'Сеть машины; в лаборатории роль внешнего сервера играет соседняя машина.', en: 'The machine’s network; in the lab a neighbouring machine plays the outside server.' },
    see: ['ip netns exec red curl -s http://<external address>'],
  },

  eOut: { label: { ru: 'наружу', en: 'outbound' }, cardOf: 'routes' },
  eFwd: { label: { ru: 'чужой пакет', en: 'not for this host' }, cardOf: 'ipf' },
  eFilter: { label: { ru: 'пересылка', en: 'forwarding' }, cardOf: 'fwd' },
  ePost: { label: 'ACCEPT', cardOf: 'post' },
  eNat: { label: 'src 203.0.113.10', cardOf: 'post' },
  eCt: { label: { ru: 'запись о подмене', en: 'NAT entry' }, cardOf: 'ct' },
  eUp: { label: { ru: 'наружу', en: 'uplink' }, cardOf: 'eth0' },

  'w.eth': {
    label: 'eth0',
    sub: { ru: 'так конец пары называется в контейнере', en: 'the pair’s end as named inside a container' },
    cardOf: 'red.veth',
  },
  'w.docker': {
    label: 'docker0',
    sub: { ru: 'мост Docker, 172.17.0.1/16', en: 'Docker’s bridge, 172.17.0.1/16' },
    src: 'text-3.ru.md, урок 6, раздел path',
    what: { ru: 'Так же устроены `docker0` в Docker и `cni0` в простом сетевом модуле Kubernetes.', en: 'Docker’s `docker0` and `cni0` of the simple Kubernetes network plugin are built the same way.' },
    who: { ru: 'dockerd при запуске создаёт мост docker0, пару veth на каждый контейнер и правило MASQUERADE.', en: 'dockerd creates docker0 at start, a veth pair per container and a MASQUERADE rule.' },
    see: ['ip addr show docker0', 'bridge link'],
  },
  'w.cni': {
    label: 'cni0',
    sub: { ru: 'мост модуля CNI bridge', en: 'the CNI bridge plugin' },
    src: 'CNI',
    what: { ru: 'CNI (Container Network Interface) — договорённость о том, как контейнерная среда просит сетевой модуль подключить под к сети. При создании пода containerd вызывает программу модуля и передаёт ей путь к сетевому пространству пода, а модуль создаёт пару veth, назначает адрес, прописывает маршруты и правила.', en: 'CNI (Container Network Interface) is the agreement on how a container runtime asks a network plugin to connect a pod. When a pod is created, containerd runs the plugin program and passes it the path of the pod’s network namespace, and the plugin creates a veth pair, assigns an address, and sets up routes and rules.' },
    who: { ru: 'Программа /opt/cni/bin/bridge по настройке из /etc/cni/net.d.', en: 'The program /opt/cni/bin/bridge, configured in /etc/cni/net.d.' },
    see: ['ls /etc/cni/net.d', 'ip addr show cni0'],
  },
};

// Invented numbers: the card says they are example values.
for (const id of ['ct', 'eNat', 'eth0', 'ext', 'routes']) text[id] = { ...text[id], example: true };
