// deep.packet — the path of one packet from curl in the red namespace to a
// server outside and back. The packet is an envelope with src and dst written
// on it; it rides the veth cable, the br-lab switch, the host's route table,
// the FORWARD turnstile and the NAT stamp, which rewrites src and files a card
// into the conntrack drawer. The way back reads the drawer and rewrites dst.
// Five breaks remove one link each and stop the envelope where the kernel
// stops the packet; a tcpdump "stethoscope" shows what each interface saw.

import { ENT } from './entities';
import { h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import { el, envelope, mover, rect, text, line, path, type Frame, type Params, type Pt, type Scene } from './kit';
import { s } from '../../../core/dom';

export const RED = '10.200.0.2';
export const BLUE = '10.200.0.3';
export const GW = '10.200.0.1';
export const HOST = '203.0.113.10';
export const SERVER = '198.51.100.7';
const SPORT = 43122;

export type Iface = 'red' | 'veth' | 'br' | 'eth0' | 'blue';
export type Spot = 'red' | 'cable' | 'bridge' | 'route' | 'fwd' | 'nat' | 'eth0' | 'server' | 'lost' | 'blue' | 'cableB';
export interface PState {
  at: Spot;
  from?: Spot;
  src: string;
  dst: string;
  reply: boolean;
  conntrack: string | null;
  dropped: number;
  seen: Partial<Record<Iface, string[]>>;
  /** The request reached the server; the reply came back to curl. */
  reached: boolean;
  back: boolean;
}

const ts = (n: number) => `12:00:0${Math.min(9, n)}.${String(100000 + n * 37).slice(1)}`;
const syn = (src: string, dst: string, n: number) => `${ts(n)} IP ${src}.${SPORT} > ${dst}.80: Flags [S], seq 1000, win 64240, length 0`;
const synack = (src: string, dst: string, n: number) => `${ts(n)} IP ${src}.80 > ${dst}.${SPORT}: Flags [S.], seq 5000, ack 1001, win 65160, length 0`;

const TIMEOUT = `curl: (28) Connection timed out after 5002 milliseconds`;

export function packetRun(p: Params, broken: Set<string>): Frame<PState>[] {
  const internet = p.target !== 'blue';
  const dstIp = internet ? SERVER : BLUE;
  const frames: Frame<PState>[] = [];
  const base: PState = { at: 'red', src: RED, dst: dstIp, reply: false, conntrack: null, dropped: 0, seen: {}, reached: false, back: false };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<PState>, see: Partial<Record<Iface, string>> = {}, stop?: Frame<PState>['stop']) => {
    const prev = frames.length ? frames[frames.length - 1].state : base;
    const seen: PState['seen'] = { ...prev.seen };
    for (const [k, v] of Object.entries(see)) seen[k as Iface] = [...(seen[k as Iface] ?? []), v!];
    frames.push({ id, caption, focus, state: { ...prev, from: prev.at, ...patch, seen }, stop });
  };
  const n = () => frames.length;
  if (internet && broken.has('noroute')) {
    push('build', bi(
      'curl в пространстве имён red собирает первый пакет соединения, SYN, к серверу 198.51.100.7. Ядро ищет маршрут в таблице red, но там есть только сеть 10.200.0.0/24, а маршрута по умолчанию нет. Пакет даже не уходит в кабель.',
      'curl in the red namespace builds the first packet of the connection, a SYN, for the server 198.51.100.7. The kernel looks for a route in red’s table, but there is only the 10.200.0.0/24 network and no default route. The packet does not even enter the cable.'),
    'red', { at: 'red', from: undefined }, {}, {
      tool: `$ ip netns exec red curl -sS http://${SERVER}/\ncurl: (7) Failed to connect to ${SERVER} port 80 after 0 ms: Could not connect to server\n$ ip netns exec red ip route get ${SERVER}\nRTNETLINK answers: Network is unreachable`,
      note: bi('Ошибка приходит мгновенно, без ожидания: ядро отказало ещё в red. Проверка — ip netns exec red ip route, в выводе нет строки default via 10.200.0.1.', 'The error comes at once, with no waiting: the kernel refused while still in red. Check with ip netns exec red ip route: there is no default via 10.200.0.1 line.'),
    });
    return frames;
  }
  push('build', internet
    ? bi('curl в пространстве имён red собирает первый пакет соединения, SYN. На конверте адрес отправителя 10.200.0.2 и адрес получателя 198.51.100.7. Это чужая сеть, поэтому по маршруту по умолчанию пакет пойдёт на шлюз 10.200.0.1 через eth0.', 'curl in the red namespace builds the first packet of the connection, a SYN. The envelope says from 10.200.0.2 to 198.51.100.7. That is a foreign network, so by the default route the packet goes to the gateway 10.200.0.1 through eth0.')
    : bi('curl в пространстве имён red собирает пакет SYN для соседа blue, 10.200.0.3. Это та же сеть 10.200.0.0/24, поэтому шлюз не нужен: пакет пойдёт к соседу напрямую через eth0.', 'curl in the red namespace builds a SYN packet for the neighbour blue, 10.200.0.3. That is the same 10.200.0.0/24 network, so no gateway is needed: the packet goes straight to the neighbour through eth0.'),
  'red', { at: 'red', from: undefined }, { red: syn(RED, dstIp, 1) });
  if (broken.has('vethdown')) {
    push('stuck', bi(
      'Пакет вошёл в eth0, но второй конец кабеля на хосте выключен. Кабель без второго конца ничего не передаёт, поэтому пакет из него не выходит, и ядро red не может даже узнать MAC-адрес получателя.',
      'The packet entered eth0, but the host end of the cable is down. A cable without its other end passes nothing, so the packet never comes out, and red’s kernel cannot even learn the receiver’s MAC address.'),
    'veth', { at: 'cable' }, {}, {
      tool: `$ ip netns exec red curl -sS http://${dstIp}/\ncurl: (7) Failed to connect to ${dstIp} port 80 after 3071 ms: Could not connect to server\n$ ip netns exec red ip link show eth0\n2: eth0@if7: <NO-CARRIER,BROADCAST,MULTICAST,UP,M-DOWN> mtu 1500 qdisc noqueue state LOWERLAYERDOWN`,
      note: bi('Признак этой поломки — NO-CARRIER и state LOWERLAYERDOWN у eth0 внутри red. Исправляется командой ip link set veth-red up на хосте.', 'The sign of this fault is NO-CARRIER and state LOWERLAYERDOWN on eth0 inside red. ip link set veth-red up on the host fixes it.'),
    });
    return frames;
  }
  push('veth', bi(
    'Пакет уходит в eth0 и выходит из второго конца кабеля на хосте, интерфейса veth-red. Пара veth — одна трубка с двумя концами: что вошло в один, выходит из другого.',
    'The packet goes into eth0 and comes out of the cable’s other end on the host, the veth-red interface. A veth pair is one tube with two ends: what goes in one comes out of the other.'),
  'veth', { at: 'cable' }, { veth: syn(RED, dstIp, 2) });
  if (!internet) {
    push('bridge', bi(
      'Мост br-lab смотрит в свою таблицу MAC-адресов, находит адрес blue за портом veth-blue и сразу отправляет кадр туда. Стек хоста, маршруты и iptables в этом не участвуют.',
      'The br-lab bridge looks into its MAC address table, finds blue’s address behind the veth-blue port and sends the frame straight there. The host stack, routes and iptables take no part in it.'),
    'bridge', { at: 'bridge' }, { br: syn(RED, BLUE, 3) });
    push('blue', bi(
      'Кадр проходит по кабелю veth-blue и попадает в eth0 пространства имён blue. Сосед получил SYN от 10.200.0.2.',
      'The frame travels through the veth-blue cable into eth0 of the blue namespace. The neighbour has received the SYN from 10.200.0.2.'),
    'blue', { at: 'blue', reached: true }, { blue: syn(RED, BLUE, 4) });
    push('back', bi(
      'Blue отвечает пакетом SYN-ACK, и мост тем же путём возвращает его в кабель red. curl получил ответ, соединение открывается.',
      'blue answers with a SYN-ACK packet, and the bridge sends it back the same way into red’s cable. curl has got the answer, and the connection opens.'),
    'red', { at: 'red', src: BLUE, dst: RED, reply: true, back: true }, { blue: synack(BLUE, RED, 5), br: synack(BLUE, RED, 5), veth: synack(BLUE, RED, 5), red: synack(BLUE, RED, 5) });
    return frames;
  }
  push('bridge', bi(
    'Пакет попадает в мост br-lab. Он адресован не соседу, а шлюзу, то есть MAC-адресу самого моста, поэтому мост передаёт его в стек хоста через своё окно 10.200.0.1.',
    'The packet enters the br-lab bridge. It is addressed not to a neighbour but to the gateway, that is to the bridge’s own MAC address, so the bridge hands it to the host stack through its window 10.200.0.1.'),
  'bridge', { at: 'bridge' }, { br: syn(RED, SERVER, 3) });
  if (broken.has('noforward')) {
    push('route', bi(
      'Хост видит пакет, адресованный не ему. Пересылка выключена, net.ipv4.ip_forward = 0, поэтому хост не передаёт пакет дальше, а молча отбрасывает его. curl повторяет SYN, и каждый повтор останавливается здесь же.',
      'The host sees a packet that is not addressed to it. Forwarding is off, net.ipv4.ip_forward = 0, so the host does not pass the packet on but silently drops it. curl repeats the SYN, and each repeat stops right here.'),
    'route', { at: 'route' }, { br: syn(RED, SERVER, 4) }, {
      tool: `$ ip netns exec red curl -sS -m 5 http://${SERVER}/\n${TIMEOUT}\n$ sysctl net.ipv4.ip_forward\nnet.ipv4.ip_forward = 0`,
      note: bi('Признак: tcpdump на br-lab видит повторы SYN, а на eth0 хоста не видит ничего. Исправляется командой sysctl -w net.ipv4.ip_forward=1.', 'The sign: tcpdump on br-lab sees repeated SYNs, while on the host’s eth0 it sees nothing. sysctl -w net.ipv4.ip_forward=1 fixes it.'),
    });
    return frames;
  }
  push('route', bi(
    'Пересылка включена, и хост ищет маршрут к 198.51.100.7 в своей таблице. Подходит маршрут по умолчанию через внешний интерфейс eth0.',
    'Forwarding is on, and the host looks up a route to 198.51.100.7 in its table. The default route through the external eth0 interface matches.'),
  'route', { at: 'route' });
  if (broken.has('fwddrop')) {
    push('fwd', bi(
      'Пересылаемый пакет проходит цепочку FORWARD. Политика цепочки DROP, разрешающего правила для сети 10.200.0.0/24 нет, и турникет закрыт: пакет отброшен, счётчик политики растёт.',
      'A forwarded packet goes through the FORWARD chain. The chain policy is DROP, there is no rule allowing 10.200.0.0/24, and the turnstile is shut: the packet is dropped, and the policy counter grows.'),
    'fwd', { at: 'fwd', dropped: 3 }, { br: syn(RED, SERVER, 4) }, {
      tool: `$ ip netns exec red curl -sS -m 5 http://${SERVER}/\n${TIMEOUT}\n$ iptables -L FORWARD -v -n\nChain FORWARD (policy DROP 3 packets, 180 bytes)`,
      note: bi('Признак: счётчик политики DROP в iptables -L FORWARD -v -n растёт с каждой попыткой. Docker ставит эту политику при установке, поэтому для своей сети нужно правило iptables -A FORWARD -s 10.200.0.0/24 -j ACCEPT и такое же для ответов.', 'The sign: the DROP policy counter in iptables -L FORWARD -v -n grows with each attempt. Docker sets this policy when it is installed, so your own network needs a rule iptables -A FORWARD -s 10.200.0.0/24 -j ACCEPT and the same for replies.'),
    });
    return frames;
  }
  push('fwd', bi(
    'Пакет проходит турникет цепочки FORWARD: политика ACCEPT, и хост пропускает его дальше, к выходу.',
    'The packet passes the turnstile of the FORWARD chain: the policy is ACCEPT, and the host lets it on towards the exit.'),
  'fwd', { at: 'fwd' });
  const nomasq = broken.has('nomasq');
  if (nomasq) {
    push('nat', bi(
      'В цепочке POSTROUTING таблицы nat правила MASQUERADE нет, и отметка NAT не ставится: адрес отправителя остаётся частным, 10.200.0.2. Conntrack всё равно записывает соединение, но без подмены.',
      'There is no MASQUERADE rule in the POSTROUTING chain of the nat table, and the stamp does nothing: the sender address stays private, 10.200.0.2. conntrack still records the connection, but without any rewrite.'),
    'nat', { at: 'nat', conntrack: `tcp      6 118 SYN_SENT src=${RED} dst=${SERVER} sport=${SPORT} dport=80 [UNREPLIED] src=${SERVER} dst=${RED} sport=80 dport=${SPORT} mark=0 use=1` });
    push('out', bi(
      'Пакет уходит через eth0 и доходит до сервера с адресом отправителя 10.200.0.2. Запрос дошёл: сервер его получил.',
      'The packet leaves through eth0 and reaches the server with the sender address 10.200.0.2. The request got through: the server received it.'),
    'server', { at: 'server', reached: true }, { eth0: syn(RED, SERVER, 5) });
    push('lost', bi(
      'Сервер отвечает на 10.200.0.2, но это частный адрес, и маршрутизаторы интернета не знают, куда его доставить. Ответ теряется по дороге, и curl ждёт до тайм-аута.',
      'The server answers 10.200.0.2, but that is a private address, and the routers of the internet do not know where to deliver it. The reply is lost on the way, and curl waits until the timeout.'),
    'net', { at: 'lost', src: SERVER, dst: RED, reply: true }, {}, {
      tool: `$ ip netns exec red curl -sS -m 5 http://${SERVER}/\n${TIMEOUT}\n$ tcpdump -ni eth0 port 80\n${syn(RED, SERVER, 5)}`,
      note: bi('Признак: tcpdump на eth0 хоста показывает уходящие пакеты с адресом 10.200.0.2 и ни одного ответа. Исправляется правилом iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE.', 'The sign: tcpdump on the host’s eth0 shows outgoing packets from 10.200.0.2 and no replies at all. The rule iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE fixes it.'),
    });
    return frames;
  }
  const ct = `tcp      6 118 SYN_SENT src=${RED} dst=${SERVER} sport=${SPORT} dport=80 [UNREPLIED] src=${SERVER} dst=${HOST} sport=80 dport=${SPORT} mark=0 use=1`;
  push('nat', bi(
    'Отметка NAT в цепочке POSTROUTING: правило MASQUERADE заменяет адрес отправителя 10.200.0.2 адресом eth0 хоста, 203.0.113.10. Ядро кладёт карточку об этой подмене в картотеку conntrack.',
    'The NAT stamp in the POSTROUTING chain: the MASQUERADE rule replaces the sender address 10.200.0.2 with the address of the host’s eth0, 203.0.113.10. The kernel files a card about this rewrite into the conntrack drawer.'),
  'nat', { at: 'nat', src: HOST, conntrack: ct });
  push('out', bi(
    'Пакет уходит через eth0 в интернет. Сервер 198.51.100.7 видит запрос от 203.0.113.10 и ничего не знает о пространстве имён red.',
    'The packet leaves through eth0 into the internet. The server 198.51.100.7 sees a request from 203.0.113.10 and knows nothing about the red namespace.'),
  'server', { at: 'server', reached: true }, { eth0: syn(HOST, SERVER, 4) });
  push('reply', bi(
    'Сервер отвечает пакетом SYN-ACK на адрес хоста 203.0.113.10, и ответ приходит на eth0.',
    'The server answers with a SYN-ACK packet to the host address 203.0.113.10, and the reply arrives at eth0.'),
  'eth0', { at: 'eth0', src: SERVER, dst: HOST, reply: true }, { eth0: synack(SERVER, HOST, 5) });
  push('unnat', bi(
    'Ядро находит в картотеке conntrack карточку этого соединения и возвращает в пакет настоящий адрес получателя, 10.200.0.2. Состояние соединения в карточке меняется на SYN_RECV.',
    'The kernel finds this connection’s card in the conntrack drawer and puts the real receiver address, 10.200.0.2, back into the packet. The state on the card changes to SYN_RECV.'),
  'conntrack', { at: 'nat', dst: RED, conntrack: ct.replace('118 SYN_SENT', '58 SYN_RECV').replace(' [UNREPLIED]', '') });
  push('back', bi(
    'По маршруту к сети 10.200.0.0/24 ответ уходит в мост, мост находит порт veth-red, и пакет по кабелю возвращается в red. curl получил ответ, соединение открывается.',
    'Following the route to 10.200.0.0/24 the reply goes into the bridge, the bridge finds the veth-red port, and the packet returns through the cable into red. curl has its answer, and the connection opens.'),
  'red', { at: 'red', back: true }, { br: synack(SERVER, RED, 6), veth: synack(SERVER, RED, 6), red: synack(SERVER, RED, 6) });
  void n;
  return frames;
}

const P = (narrow: boolean): Record<Spot, Pt> => narrow
  ? { red: [80, 70], cable: [80, 160], bridge: [190, 230], route: [190, 320], fwd: [190, 400], nat: [190, 480], eth0: [190, 560], server: [190, 650], lost: [320, 610], blue: [300, 70], cableB: [300, 160] }
  : { red: [75, 100], cable: [175, 100], bridge: [262, 100], route: [360, 100], fwd: [455, 100], nat: [550, 100], eth0: [662, 100], server: [800, 100], lost: [800, 220], blue: [75, 320], cableB: [175, 320] };

export const packetScene: Scene<PState> = {
  id: 'deep.packet',
  title: bi('Путь пакета из контейнера в интернет и обратно', 'The path of a packet from a container to the internet and back'),
  summary: bi(
    'Слева пространства имён red и blue, посередине мост br-lab и стек хоста с таблицей маршрутов, турникетом FORWARD и отметкой NAT, справа eth0 хоста и сервер в интернете. Пакет изображён конвертом с адресами отправителя и получателя. Под схемой стетоскоп показывает, что увидел бы tcpdump на выбранном интерфейсе.',
    'On the left are the red and blue namespaces; in the middle the br-lab bridge and the host stack with the route table, the FORWARD turnstile and the NAT stamp; on the right the host’s eth0 and a server on the internet. The packet is an envelope with the sender and receiver addresses. Under the drawing is a stethoscope: what tcpdump would see on the chosen interface.'),
  legend: [
    { cls: 'sw-env', text: bi('пакет: адрес отправителя и адрес получателя', 'the packet: sender and receiver addresses') },
    { cls: 'sw-ns', text: bi('сетевое пространство имён', 'a network namespace') },
    { cls: 'sw-err', text: bi('здесь пакет остановился', 'the packet stopped here') },
  ],
  knobs: [
    { id: 'target', label: bi('Куда отправить пакет', 'Where to send the packet'), kind: 'choice', default: 'net', options: [{ id: 'net', label: bi('в интернет, 198.51.100.7', 'to the internet, 198.51.100.7') }, { id: 'blue', label: bi('соседу blue, 10.200.0.3', 'to the neighbour blue, 10.200.0.3') }] },
  ],
  breaks: [
    { id: 'noforward', label: bi('Пересылка выключена (ip_forward=0)', 'Forwarding is off (ip_forward=0)') },
    { id: 'nomasq', label: bi('Нет правила MASQUERADE', 'No MASQUERADE rule') },
    { id: 'noroute', label: bi('В red нет маршрута по умолчанию', 'red has no default route') },
    { id: 'fwddrop', label: bi('Политика FORWARD = DROP', 'FORWARD policy is DROP') },
    { id: 'vethdown', label: bi('Конец кабеля на хосте выключен (veth-red down)', 'The host end of the cable is down (veth-red down)') },
  ],
  asks: [{
    id: 'nomasq',
    prompt: bi('Правило MASQUERADE удалено, всё остальное работает. Дойдёт ли запрос до сервера в интернете?', 'The MASQUERADE rule is deleted; everything else works. Will the request reach the server on the internet?'),
    options: [
      { id: 'half', text: bi('Дойдёт, но ответ не вернётся', 'It will get there, but the reply will not come back') },
      { id: 'no', text: bi('Не дойдёт: хост отбросит пакет', 'It will not: the host drops the packet') },
      { id: 'yes', text: bi('Дойдёт, и ответ вернётся', 'It will get there, and the reply will come back') },
    ],
    trigger: (c, p) => c.kind === 'break' && c.id === 'nomasq' && c.on && p.target !== 'blue',
    resolve: (f) => { const l = f[f.length - 1].state; return l.reached && !l.back ? 'half' : l.reached ? 'yes' : 'no'; },
    why: bi('Без NAT пакет уходит с частным адресом 10.200.0.2. Сервер его получает и отвечает, но ответ на частный адрес интернет никуда не доставит.', 'Without NAT the packet leaves with the private address 10.200.0.2. The server receives it and answers, but the internet cannot deliver a reply to a private address.'),
  }],
  cards: {
    red: { title: bi('Пространство имён red', 'The red namespace'), what: bi('Сетевое пространство имён «контейнера» с curl. В нём интерфейс eth0 с адресом 10.200.0.2 и маршрут по умолчанию через 10.200.0.1.', 'The network namespace of the “container” with curl. It has eth0 with 10.200.0.2 and a default route via 10.200.0.1.'), who: bi('ip netns add red, адрес и маршрут — ip -n red addr и ip -n red route.', 'ip netns add red; the address and route come from ip -n red addr and ip -n red route.'), see: 'ip -n red addr; ip -n red route' },
    blue: { title: bi('Пространство имён blue', 'The blue namespace'), what: bi('Второй «контейнер» в той же сети, 10.200.0.3.', 'A second “container” in the same network, 10.200.0.3.'), who: bi('ip netns add blue.', 'ip netns add blue.'), see: 'ip -n blue addr' },
    veth: { title: bi('Пара veth red', 'The red veth pair'), what: ENT.veth, who: bi('ip link add veth-red type veth peer name eth0 netns red.', 'ip link add veth-red type veth peer name eth0 netns red.'), see: 'ip link show veth-red' },
    vethB: { title: bi('Пара veth blue', 'The blue veth pair'), what: bi('Такой же кабель для blue.', 'The same kind of cable for blue.'), who: bi('ip link add veth-blue type veth peer name eth0 netns blue.', 'ip link add veth-blue type veth peer name eth0 netns blue.'), see: 'ip link show veth-blue' },
    bridge: { title: bi('Мост br-lab', 'The br-lab bridge'), what: ENT.bridge, who: bi('ip link add br-lab type bridge, адрес — ip addr add 10.200.0.1/24 dev br-lab.', 'ip link add br-lab type bridge; the address is ip addr add 10.200.0.1/24 dev br-lab.'), see: 'bridge fdb show br br-lab' },
    route: { title: bi('Таблица маршрутов хоста', 'The host’s route table'), what: ENT.defaultRoute, who: bi('Ядро и администратор: ip route, sysctl.', 'The kernel and the administrator: ip route, sysctl.'), see: 'ip route; sysctl net.ipv4.ip_forward' },
    fwd: { title: bi('Цепочка FORWARD', 'The FORWARD chain'), what: ENT.netfilter, who: bi('iptables, а Docker ставит политику DROP сам.', 'iptables; Docker sets the DROP policy itself.'), see: 'iptables -L FORWARD -v -n' },
    nat: { title: bi('Отметка NAT (MASQUERADE)', 'The NAT stamp (MASQUERADE)'), what: ENT.nat, who: bi('iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE.', 'iptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE.'), see: 'iptables -t nat -L POSTROUTING -v -n' },
    conntrack: { title: bi('Картотека conntrack', 'The conntrack drawer'), what: ENT.conntrack, who: bi('Ядро заполняет её само для каждого нового соединения.', 'The kernel fills it by itself for every new connection.'), see: 'conntrack -L' },
    eth0: { title: bi('eth0 хоста', 'The host’s eth0'), what: bi('Внешний интерфейс хоста с адресом 203.0.113.10.', 'The host’s external interface with the address 203.0.113.10.'), who: bi('Настроен при установке машины.', 'Set up when the machine was installed.'), see: 'tcpdump -ni eth0 port 80' },
    server: { title: bi('Сервер в интернете', 'A server on the internet'), what: bi('Веб-сервер 198.51.100.7. Он видит только адрес отправителя на конверте.', 'The web server 198.51.100.7. It sees only the sender address on the envelope.'), who: bi('Чужая машина.', 'Someone else’s machine.'), see: `curl -v http://${SERVER}/` },
    net: { title: bi('Интернет', 'The internet'), what: bi('Маршрутизаторы между хостом и сервером. Частные адреса вроде 10.200.0.2 они не доставляют.', 'The routers between the host and the server. They do not deliver private addresses such as 10.200.0.2.'), who: bi('Провайдеры.', 'Providers.'), see: `traceroute ${SERVER}` },
    packet: { title: bi('Пакет', 'The packet'), what: bi('Первый пакет TCP-соединения curl, SYN, или ответ SYN-ACK. На конверте адреса, которые видит каждый следующий участник.', 'The first TCP packet of curl’s connection, a SYN, or the SYN-ACK reply. The envelope shows the addresses each next hop sees.'), who: bi('Его собирает ядро по просьбе curl.', 'The kernel builds it at curl’s request.'), see: 'tcpdump -ni br-lab' },
  },
  size: (n) => (n ? { w: 380, h: 720 } : { w: 860, h: 400 }),
  run: (p, b) => packetRun(p, b),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const pt = P(n);
    const b = new Set<string>();
    void b;
    const stopHere = f.stop ? st.at : null;
    const box = (spot: Spot, w: number, hgt: number, cls: string) => rect(pt[spot][0] - w / 2, pt[spot][1] - hgt / 2, w, hgt, stopHere === spot ? 'box-err' : cls, 8);
    // namespaces
    g.append(el('red', packetScene, '', box('red', 120, 90, 'box-ns'), text(pt.red[0], pt.red[1] - 26, 'red', 'dx-big', 0, 'middle'), text(pt.red[0], pt.red[1] + 34, `eth0 ${RED}`, 'dx-mono dx-small', 0, 'middle')));
    g.append(el('blue', packetScene, v.p.target === 'blue' ? '' : 'pale', box('blue', 120, 90, 'box-ns'), text(pt.blue[0], pt.blue[1] - 26, 'blue', 'dx-big', 0, 'middle'), text(pt.blue[0], pt.blue[1] + 34, `eth0 ${BLUE}`, 'dx-mono dx-small', 0, 'middle')));
    // host stack frame
    if (!n) g.append(s('rect', { x: 225, y: 30, width: 495, height: 250, rx: 10, class: 'box-kernel', style: 'fill-opacity:0.35' }));
    if (!n) g.append(text(235, 46, t(bi('хост: мост и сетевой стек', 'host: bridge and network stack')), 'dx-small dx-muted'));
    // cables (veth tubes)
    const down = v.p && f.stop && f.id === 'stuck';
    const tube = (id: string, a: Pt, bb: Pt, lbl: string, off: boolean) => el(id, packetScene, '', path(`M${a[0]} ${a[1]} L${bb[0]} ${bb[1]}`, off ? 'tube tube-off' : 'tube'), line(a, bb, 'wire-thin'),
      text((a[0] + bb[0]) / 2 + (n ? 8 : 0), (a[1] + bb[1]) / 2 - (n ? 0 : 10), lbl, 'dx-mono dx-small', 0, n ? 'start' : 'middle'));
    const brTop: Pt = n ? [pt.bridge[0] - 60, pt.bridge[1]] : [pt.bridge[0], pt.bridge[1]];
    g.append(tube('veth', n ? [pt.red[0], pt.red[1] + 45] : [pt.red[0] + 60, pt.red[1]], n ? [pt.red[0], pt.bridge[1]] : [brTop[0] - 18, pt.red[1]], 'veth-red', !!down));
    g.append(tube('vethB', n ? [pt.blue[0], pt.blue[1] + 45] : [pt.blue[0] + 60, pt.blue[1]], n ? [pt.blue[0], pt.bridge[1]] : [brTop[0] - 18, pt.blue[1]], 'veth-blue', false));
    // bridge: a switch with ports
    const bx = n ? 40 : pt.bridge[0] - 18, by = n ? pt.bridge[1] - 16 : 70, bw = n ? 300 : 36, bh = n ? 32 : 280;
    const brg = el('bridge', packetScene, '', rect(bx, by, bw, bh, stopHere === 'bridge' ? 'box-err' : 'box-proc', 6),
      text(n ? bx + bw / 2 : bx + bw / 2, n ? by + 21 : by + bh + 16, 'br-lab 10.200.0.1', 'dx-mono dx-small', 0, 'middle'));
    g.append(brg);
    // route, FORWARD turnstile, NAT stamp
    const station = (id: Spot, cardId: string, title: string, sub: string) => el(cardId, packetScene, '', box(id, 86, 54, 'box'), text(pt[id][0], pt[id][1] - 6, title, 'dx-small', 0, 'middle'), text(pt[id][0], pt[id][1] + 10, sub, 'dx-mono dx-small dx-muted', 0, 'middle'));
    g.append(station('route', 'route', t(bi('маршруты', 'routes')), 'ip_forward=' + (f.stop && f.id === 'route' ? '0' : '1')));
    g.append(station('fwd', 'fwd', 'FORWARD', f.stop && f.id === 'fwd' ? `DROP ${st.dropped}` : 'ACCEPT'));
    // turnstile arms
    const [fx, fy] = pt.fwd;
    const closed = !!(f.stop && f.id === 'fwd');
    g.append(line([fx - 43, fy + 27], [fx - 43 + (closed ? 0 : 10), fy + 40], closed ? 'wire-err' : 'wire'));
    g.append(station('nat', 'nat', 'NAT', f.id === 'nat' && v.p && st.src === RED && st.conntrack ? t(bi('нет правила', 'no rule')) : 'MASQUERADE'));
    if (st.at === 'nat' && st.src === HOST && f.id === 'nat') g.append(s('circle', { cx: pt.nat[0] + 32, cy: pt.nat[1] - 20, r: 9, class: 'fill-err dx-pop' }));
    // conntrack drawer
    const cx = n ? 210 : pt.nat[0] - 75, cy = n ? pt.nat[1] - 24 : 180;
    g.append(el('conntrack', packetScene, '', rect(cx, cy, n ? 150 : 150, 48, 'box', 4), rect(cx + 50, cy + 18, 50, 6, 'chip', 2),
      text(cx + (n ? 75 : 75), cy + 14, 'conntrack', 'dx-small', 0, 'middle'),
      st.conntrack ? text(cx + 75, cy + 40, st.conntrack.includes('SYN_RECV') ? 'SYN_RECV' : 'SYN_SENT', 'dx-mono dx-small dx-okt', 0, 'middle') : text(cx + 75, cy + 40, t(bi('пусто', 'empty')), 'dx-small dx-muted', 0, 'middle')));
    if (!n) g.append(line([pt.nat[0], pt.nat[1] + 27], [pt.nat[0], cy], 'wire-dash'));
    // eth0, internet, server
    g.append(el('eth0', packetScene, '', box('eth0', 100, 40, 'box'), text(pt.eth0[0], pt.eth0[1] - 2, 'eth0', 'dx-small', 0, 'middle'), text(pt.eth0[0], pt.eth0[1] + 12, HOST, 'dx-mono dx-small dx-muted', 0, 'middle')));
    g.append(el('server', packetScene, '', box('server', 104, 50, 'box'), text(pt.server[0], pt.server[1] - 4, t(bi('сервер', 'server')), 'dx-small', 0, 'middle'), text(pt.server[0], pt.server[1] + 12, SERVER, 'dx-mono dx-small dx-muted', 0, 'middle')));
    g.append(el('net', packetScene, '', s('ellipse', { cx: pt.lost[0] - (n ? 0 : 10), cy: pt.lost[1], rx: 58, ry: 30, class: f.id === 'lost' ? 'box-err' : 'box' }), text(pt.lost[0] - (n ? 0 : 10), pt.lost[1] + 4, t(bi('интернет', 'internet')), 'dx-small', 0, 'middle')));
    // wires between stations
    const order: Spot[] = ['route', 'fwd', 'nat', 'eth0', 'server'];
    for (let i = 0; i + 1 < order.length; i++) {
      const a = pt[order[i]], c = pt[order[i + 1]];
      g.append(n ? line([a[0], a[1] + 27], [c[0], c[1] - 27], 'wire-thin') : line([a[0] + 43, a[1]], [c[0] - 50, c[1]], 'wire-thin'));
    }
    g.append(n ? line([pt.bridge[0], pt.bridge[1] + 16], [pt.route[0], pt.route[1] - 27], 'wire-thin') : line([pt.bridge[0] + 18, pt.bridge[1]], [pt.route[0] - 43, pt.route[1]], 'wire-thin'));
    // envelope
    const spot = st.at;
    const lines = [`src ${st.src}`, `dst ${st.dst}`];
    const shift: Pt = n ? [0, -48] : [0, -52];
    const at = (sp: Spot): Pt => [pt[sp][0] + shift[0], pt[sp][1] + shift[1]];
    const envG = el('packet', packetScene, '', envelope(lines, st.reply ? 'ok' : '', 118) as unknown as SVGElement);
    g.append(mover(st.from ? at(st.from) : undefined, at(spot), v, envG as unknown as SVGElement));
  },
  below(f, p, api) {
    const iface = (p.__iface as string) ?? 'br';
    const set = (k: string) => { p.__iface = k; api.rerender(); };
    const names: [string, string][] = [['red', 'red: eth0'], ['veth', 'veth-red'], ['br', 'br-lab'], ['eth0', 'eth0'], ['blue', 'blue: eth0'], ['ct', 'conntrack -L']];
    const st = f.state;
    const cmd = iface === 'ct' ? '# conntrack -L' : iface === 'red' || iface === 'blue' ? `# ip netns exec ${iface} tcpdump -ni eth0 tcp port 80` : `# tcpdump -ni ${iface === 'veth' ? 'veth-red' : iface === 'br' ? 'br-lab' : 'eth0'} tcp port 80`;
    const body = iface === 'ct'
      ? (st.conntrack ? `${st.conntrack}\nconntrack v1.4.9 (conntrack-tools): 1 flow entries have been shown.` : 'conntrack v1.4.9 (conntrack-tools): 0 flow entries have been shown.')
      : (st.seen[iface as Iface] ?? []).join('\n') || t(bi('(пакетов не видно)', '(no packets seen)'));
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Стетоскоп: что видно на интерфейсе', 'Stethoscope: what the interface sees'))),
      h('div.segmented', { role: 'radiogroup' }, ...names.map(([k, label]) => h('label', {}, h('input', { type: 'radio', name: 'dx-packet-iface', checked: iface === k, 'data-dx-key': `if-${k}`, onchange: () => set(k) }), h('span', {}, label)))),
      h('pre.dx-term', { 'aria-live': 'polite' }, `${cmd}\n${body}`));
  },
  delta(_a, next, c) {
    if (c.kind === 'break') {
      const last = next[next.length - 1];
      return c.on
        ? fmt(bi('Теперь пакет останавливается на шаге {k}, и схема показывает сообщение, которое вы увидите в терминале.', 'Now the packet stops at step {k}, and the diagram shows the message you will see in the terminal.'), { k: next.findIndex((x) => x.stop) + 1 || next.length })
        : last.state.back ? bi('Звено починено, и ответ снова доходит до curl.', 'The link is fixed, and the reply reaches curl again.') : null;
    }
    if (c.kind === 'param') return c.value === 'blue'
      ? bi('Теперь пакет идёт соседу по той же сети: мост пересылает его сам, без маршрутов, FORWARD и NAT.', 'Now the packet goes to a neighbour on the same network: the bridge forwards it by itself, without routes, FORWARD or NAT.')
      : bi('Теперь пакет идёт в интернет: через стек хоста, FORWARD и NAT.', 'Now the packet goes to the internet: through the host stack, FORWARD and NAT.');
    return null;
  },
};
