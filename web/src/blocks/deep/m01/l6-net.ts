// Lesson 6 «Сеть контейнера: пара veth, мост и NAT» (text-3.ru.md). Portions:
// the hook and an empty namespace; the cable and the bridge with the steps
// that build them; forwarding and the address rewrite with the NAT step; the
// whole path of a packet, its tools, CNI, netfilter under «Подробнее», the
// explainer, conntrack (experienced level), netem under «Подробнее»; the
// path quiz; the summary.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { NET_LAB } from './tasks-net';
import { S, src } from '../sources';
import { dHowto, look, mcq, more, options, quiz, step, text, diagram } from '../shared';

export const NET_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.net-path',
    kind: 'order',
    prompt: bi('Расставьте шаги пути пакета от `curl` в `red` до интернета', 'Put the steps of a packet’s path from `curl` in `red` to the internet in order'),
    steps: [
      { id: 'eth0', text: bi('eth0 в red', 'eth0 in red') },
      { id: 'peer', text: bi('второй конец пары veth на хосте', 'the second end of the veth pair on the host') },
      { id: 'bridge', text: bi('мост br-lab', 'the bridge br-lab') },
      { id: 'forward', text: bi('маршрутизация и цепочка FORWARD', 'routing and the FORWARD chain') },
      { id: 'nat', text: bi('подмена адреса в POSTROUTING', 'the address rewrite in POSTROUTING') },
      { id: 'out', text: bi('внешний интерфейс хоста', 'the host’s outside interface') },
    ],
    concepts: ['deep.veth', 'deep.bridge', 'deep.nat'],
  },
  mcq(
    'deep.q.net-masq',
    bi(
      'Из `red` пингуется мост `10.200.0.1`, но ping до `1.1.1.1` не получает ответов, а `tcpdump` на внешнем интерфейсе хоста показывает исходящие пакеты с адресом `10.200.0.2`. Что не так?',
      'From `red` the bridge `10.200.0.1` answers ping, but a ping to `1.1.1.1` gets no replies, and `tcpdump` on the host’s outside interface shows outgoing packets with the address `10.200.0.2`. What is wrong?',
    ),
    options(
      [bi('Нет правила MASQUERADE.', 'There is no MASQUERADE rule.'), bi('Пакеты уходят с частным адресом, и ответы на него не возвращаются.', 'The packets leave with a private address, and the replies to it do not come back.')],
      [bi('Выключена пересылка.', 'Forwarding is off.'), bi('Без пересылки пакеты не появились бы на внешнем интерфейсе.', 'Without forwarding the packets would not show up on the outside interface.')],
      [bi('В red нет маршрута по умолчанию.', 'There is no default route in red.'), bi('Без маршрута ping сразу ответил бы Network is unreachable, и пакеты не дошли бы до хоста.', 'Without a route ping would answer Network is unreachable at once, and the packets would not reach the host.')],
    ),
    ['deep.nat', 'deep.conntrack'],
  ),
  mcq(
    'deep.q.net-bridge-ip',
    bi('Зачем мосту `br-lab` IP-адрес?', 'Why does the bridge `br-lab` have an IP address?'),
    options(
      bi('С адресом хост становится участником сети контейнеров, и контейнеры указывают этот адрес как шлюз по умолчанию.', 'With an address the host becomes a member of the containers’ network, and the containers name this address as their default gateway.'),
      [
        bi('Без адреса мост не пересылает кадры между портами.', 'Without an address the bridge does not forward frames between its ports.'),
        bi('Мост пересылает кадры между подключёнными интерфейсами и без адреса; адрес нужен, чтобы с ним мог общаться сам хост.', 'The bridge forwards frames between the attached interfaces without an address too; the address is there so that the host itself can talk to them.'),
      ],
    ),
    ['deep.bridge'],
  ),
];

const INTRO_RU = 'Вы root на машине Linux в браузере. Вы проведёте сеть в пустое пространство имён `red`, затем в `blue`, соедините их мостом и выпустите `red` в сеть через NAT.';
const INTRO_EN = 'You are root on a Linux machine in your browser. You will connect the empty namespace `red` to the network, then `blue`, join them with a bridge and give `red` access to the outside network through NAT.';
export const NET_INTRO = bi(INTRO_RU, INTRO_EN);

export const net: Lesson = {
  id: 'deep.net',
  block: 'deep',
  title: bi('Сеть контейнера: пара veth, мост и NAT', 'The container’s network: a veth pair, a bridge and NAT'),
  summary: bi(
    'Пара veth — это кабель между пространством имён контейнера и хостом, мост — коммутатор на хосте, к которому подключены вторые концы кабелей, а адрес моста служит контейнерам шлюзом.',
    'A veth pair is a cable between the container’s namespace and the host, a bridge is a switch on the host that the second ends of the cables plug into, and the bridge’s address serves the containers as their gateway.',
  ),
  introduces: ['deep.veth', 'deep.bridge', 'deep.ip-forward', 'deep.netfilter', 'deep.nat', 'deep.conntrack', 'deep.cni'],
  uses: ['deep.namespace'],
  tier: 'core',
  minutes: 70,
  sources: src([S.veth, S.ipNetns, S.conntrack, S.tcNetem, S.cniBridge, S.k8sNetworkPlugins], [S.ruNatWiki, S.veth, S.ipNetns, S.conntrack, S.cniBridge]),
  sections: [
    text(
      'hook',
      'Новое сетевое пространство имён пусто: в нём есть только интерфейс `lo`, и тот выключен. Процесс в таком пространстве не может отправить ни одного пакета ни соседнему контейнеру, ни в интернет. Тем не менее `curl` из контейнера Docker работает сразу, а поды Kubernetes видят друг друга по адресам. Значит, кто-то при запуске контейнера проводит сеть в его пространство имён. В этом уроке вы проведёте её сами: создадите два пространства имён, соедините их проводами с мостом на хосте и выпустите в интернет через NAT. То же самое делают Docker со своим мостом `docker0` и сетевой модуль Kubernetes с мостом `cni0`.',
      'A new network namespace is empty: it holds only the interface `lo`, and even that one is down. A process in such a namespace cannot send a single packet, neither to a neighbouring container nor to the internet. Yet `curl` in a Docker container works right away, and Kubernetes pods see each other by their addresses. So something connects the container’s namespace to the network when the container starts. In this lesson you will do it yourself: you will create two namespaces, wire them to a bridge on the host and give them internet access through NAT. Docker does the same with its bridge `docker0`, and so does the Kubernetes network plugin with the bridge `cni0`.',
      'hook',
    ),
    step('try-empty', NET_LAB, ['empty'], { intro: NET_INTRO }),
    text(
      'veth',
      'Чтобы соединить пространство имён с хостом, нужен интерфейс, у которого один конец внутри пространства, а другой снаружи. Такой интерфейс называется [[deep.veth|парой veth]] (virtual ethernet), и проще всего представить его как сетевой кабель. Ядро создаёт два интерфейса сразу, и всё, что отправлено в один конец, выходит из другого. Один конец переносят в пространство имён контейнера и обычно называют там `eth0`, а второй оставляют на хосте.',
      'To join a namespace to the host you need an interface with one end inside the namespace and the other outside. Such an interface is called a [[deep.veth|veth pair]] (virtual ethernet), and the easiest way to picture it is as a network cable. The kernel creates the two interfaces at once, and whatever is sent into one end comes out of the other. One end is moved into the container’s namespace and is usually called `eth0` there, and the other stays on the host.',
    ),
    text(
      'bridge',
      'Если контейнеров несколько, каждый получает свой кабель, и вторые концы всех кабелей нужно куда-то подключить. Для этого на хосте создают [[deep.bridge|мост]] (bridge), то есть программный коммутатор. Мост пересылает кадры между подключёнными к нему интерфейсами по их MAC-адресам, как обычный коммутатор в серверной. Если мосту дать IP-адрес, например `10.200.0.1/24`, хост сам становится участником этой сети, и контейнеры могут указать этот адрес как шлюз по умолчанию: всё, что предназначено не соседям по мосту, они отправят хосту.',
      'If there are several containers, each gets its own cable, and the second ends of all the cables have to be plugged in somewhere. For that a [[deep.bridge|bridge]] is created on the host, that is, a software switch. The bridge forwards frames between the interfaces attached to it by their MAC addresses, like an ordinary switch in a server room. If you give the bridge an IP address, for example `10.200.0.1/24`, the host itself becomes a member of this network, and the containers can name that address as their default gateway: everything not meant for their neighbours on the bridge they will send to the host.',
    ),
    ...diagram(
      'deep.d.netns',
      bi(
        'Схема ниже показывает сеть, которую вы соберёте в следующих заданиях. Начните слева, с пространств имён `red` и `blue`, у каждого из которых свой конец кабеля, и проследите кабели до моста `br-lab` на хосте. Правую колонку, путь пакета наружу через пересылку и NAT, мы разберём сразу после заданий.',
        'The diagram below shows the network you will build in the next tasks. Start on the left, with the namespaces `red` and `blue`, each with its own end of a cable, and follow the cables to the bridge `br-lab` on the host. The right column, the way of a packet out through forwarding and NAT, is what we cover right after the tasks.',
      ),
      dHowto(bi('Кнопка «Как это в Docker и Kubernetes» подписывает, как те же части называются у `docker0` и `cni0`.', 'The “The same in Docker and Kubernetes” button labels what the same parts are called with `docker0` and `cni0`.')),
    ),
    step('try-wire', NET_LAB, ['bridge', 'cable', 'inside']),
    step('try-blue', NET_LAB, ['blue']),
    quiz('quiz-bridge', 'deep.q.net-bridge-ip'),
    text(
      'route',
      'Пакет, который контейнер отправляет не соседу по мосту, а наружу, попадает в сетевой стек хоста, и хост решает, что с ним делать. Чтобы хост пересылал пакеты из одного интерфейса в другой, а не только принимал адресованные ему самому, нужно включить пересылку: `sysctl -w net.ipv4.ip_forward=1`. Пересылаемые пакеты проходят цепочку FORWARD межсетевого экрана iptables, и если в ней стоит запрещающее правило, пакет дальше не пойдёт. Docker, например, при установке ставит политику этой цепочки в DROP и сам добавляет разрешения для своих мостов.\n\nОстаётся адрес. Сеть `10.200.0.0/24` частная, и маршрутизаторы интернета не знают, куда возвращать ответы на такой адрес. Поэтому перед выходом из хоста адрес отправителя подменяют адресом самого хоста. Эта подмена называется [[deep.nat|NAT]] (трансляция адресов), и правило выглядит так:\n\n```\niptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE\n```\n\nДействие MASQUERADE подставляет адрес того интерфейса, через который пакет уходит. Ядро запоминает каждую такую подмену в таблице отслеживания соединений [[deep.conntrack|conntrack]], и когда приходит ответ, оно по этой таблице восстанавливает настоящий адрес получателя, `10.200.0.2`, и отправляет ответ по мосту в нужный кабель. Если правила NAT нет, запрос уходит наружу с частным адресом отправителя, а ответ не возвращается.',
      'A packet that the container sends not to a neighbour on the bridge but outside enters the host’s network stack, and the host decides what to do with it. For the host to pass packets from one interface to another, rather than only accept those addressed to itself, forwarding has to be turned on: `sysctl -w net.ipv4.ip_forward=1`. Forwarded packets pass the FORWARD chain of the iptables firewall, and if a rule there forbids them, the packet goes no further. Docker, for example, sets the policy of this chain to DROP when it is installed and adds the permissions for its own bridges itself.\n\nWhat is left is the address. The network `10.200.0.0/24` is private, and routers on the internet do not know where to send replies to such an address. So before the packet leaves the host, the sender’s address is replaced with the host’s own address. This replacement is called [[deep.nat|NAT]] (network address translation), and the rule looks like this:\n\n```\niptables -t nat -A POSTROUTING -s 10.200.0.0/24 -j MASQUERADE\n```\n\nThe MASQUERADE action puts in the address of the interface the packet leaves through. The kernel remembers every such rewrite in the connection tracking table, [[deep.conntrack|conntrack]], and when a reply arrives it uses this table to restore the real destination address, `10.200.0.2`, and sends the reply over the bridge into the right cable. If there is no NAT rule, the request goes out with the private sender address, and the reply never comes back.',
    ),
    step('try-nat', NET_LAB, ['nat']),
    text(
      'path',
      'Вместе путь пакета от `curl` в контейнере до сервера в интернете выглядит так. Процесс в контейнере отправляет пакет через `eth0`, то есть свой конец кабеля, по маршруту по умолчанию на шлюз `10.200.0.1`. Пакет выходит из второго конца кабеля на хосте, попадает в мост `br-lab`, и мост передаёт его стеку хоста, потому что пакет адресован не соседу. Хост находит маршрут наружу, пропускает пакет через цепочку FORWARD, а в цепочке POSTROUTING таблицы nat подменяет адрес отправителя своим. Сервер в интернете видит адрес хоста и отвечает ему, а conntrack на обратном пути возвращает в пакет адрес контейнера.',
      'Put together, the path of a packet from `curl` in the container to a server on the internet looks like this. The process in the container sends the packet through `eth0`, that is, its own end of the cable, along the default route to the gateway `10.200.0.1`. The packet comes out of the second end of the cable on the host, enters the bridge `br-lab`, and the bridge hands it to the host’s stack, because the packet is not addressed to a neighbour. The host finds a route out, lets the packet through the FORWARD chain, and in the POSTROUTING chain of the nat table replaces the sender’s address with its own. The server on the internet sees the host’s address and replies to it, and on the way back conntrack puts the container’s address into the packet again.',
    ),
    text(
      'tools',
      'На каждом участке этого пути есть инструмент, которым его проверяют, и таблица ниже собирает их в порядке движения пакета.',
      'Every hop of this path has a tool to check it with, and the table below lists them in the order the packet travels.',
    ),
    text(
      'fig-tools',
      '| Участок пути | Что проверить | Инструмент |\n|---|---|---|\n| `eth0` в `red` | адрес, интерфейс включён, маршрут | `ip -n red addr`, `ip -n red route` |\n| пара veth | пакеты выходят из кабеля | `tcpdump -i veth-red-br` |\n| `br-lab` | порты, пакеты на мосту | `bridge link`, `tcpdump -i br-lab` |\n| маршрутизация | пересылка включена | `sysctl net.ipv4.ip_forward` |\n| `FORWARD` (`filter`) | политика, счётчики | `iptables -L FORWARD -v -n` |\n| `POSTROUTING` (`nat`) | срабатывает `MASQUERADE` | `iptables -t nat -L -v -n` |\n| `eth0` хоста | отправитель — адрес хоста | `tcpdump -i eth0` |\n| ответ | подмена записана | `conntrack -L` |',
      '| Hop | What to check | Tool |\n|---|---|---|\n| `eth0` in `red` | address, link up, route | `ip -n red addr`, `ip -n red route` |\n| veth pair | packets leave the cable | `tcpdump -i veth-red-br` |\n| `br-lab` | ports, packets on the bridge | `bridge link`, `tcpdump -i br-lab` |\n| routing | forwarding is on | `sysctl net.ipv4.ip_forward` |\n| `FORWARD` (`filter`) | policy, counters | `iptables -L FORWARD -v -n` |\n| `POSTROUTING` (`nat`) | `MASQUERADE` matches | `iptables -t nat -L -v -n` |\n| host `eth0` | the sender is the host’s address | `tcpdump -i eth0` |\n| reply | the rewrite is recorded | `conntrack -L` |',
    ),
    text(
      'cni',
      'В Kubernetes у каждого пода своё сетевое пространство имён и свой адрес, и провести в него сеть поручают сетевому модулю по стандарту CNI (Container Network Interface). Самый простой модуль, bridge, делает то же, что вы сделали в этом уроке: создаёт пару veth, подключает её к мосту `cni0` и выдаёт адрес. Более сложные модули, например Cilium или Calico, вместо моста пользуются маршрутизацией и программами eBPF, но пара veth между подом и хостом есть почти у всех.',
      'In Kubernetes every pod has its own network namespace and its own address, and connecting it to the network is the job of a network plugin that follows the CNI standard (Container Network Interface). The simplest plugin, bridge, does what you do in this lesson: it creates a veth pair, attaches it to the bridge `cni0` and hands out an address. More complex plugins, Cilium or Calico for example, use routing and eBPF programs instead of a bridge, but almost all of them keep a veth pair between the pod and the host.',
    ),
    ...more(
      text(
      'about-netfilter',
      'Netfilter — часть ядра, через которую проходит каждый пакет. На пути пакета есть пять точек проверки (хуков): `PREROUTING` сразу после приёма, `INPUT` перед доставкой программе на этой машине, `FORWARD` для пакетов, которые машина пересылает дальше, `OUTPUT` для пакетов, созданных на этой машине, и `POSTROUTING` перед отправкой. В каждой точке выполняются правила из таблиц: `filter` решает, пропустить ли пакет, `nat` меняет адреса, `mangle` и `raw` нужны реже.\n\nПравила пишут командами `iptables` или `nft`. Пакет из контейнера в интернет проходит `PREROUTING`, затем решение о маршруте, затем `FORWARD` и `POSTROUTING`. Kube-proxy добавляет в таблицу `nat` свои цепочки `KUBE-SERVICES`, которые подменяют адрес сервиса на адрес одного из подов.',
      'Netfilter is the part of the kernel every packet passes through. There are five checkpoints (hooks) on a packet’s way: `PREROUTING` right after it is received, `INPUT` before it is delivered to a program on this machine, `FORWARD` for packets the machine passes on, `OUTPUT` for packets created on this machine, and `POSTROUTING` before it is sent. At each point the rules of the tables run: `filter` decides whether to let the packet through, `nat` changes addresses, and `mangle` and `raw` are needed less often.\n\nThe rules are written with the commands `iptables` or `nft`. A packet from a container to the internet passes `PREROUTING`, then the routing decision, then `FORWARD` and `POSTROUTING`. Kube-proxy adds its own chains `KUBE-SERVICES` to the `nat` table, which replace a service’s address with the address of one of its pods.',
    ),
      diagram(
        'deep.d.netfilter',
        bi(
          'Схема ниже показывает пять точек проверки на пути пакета через ядро. Начните слева сверху, откуда приходит пакет, и проследите, куда решение о маршруте отправляет пакет, адресованный этой машине, и пакет, который она пересылает дальше.',
          'The diagram below shows the five checkpoints on a packet’s way through the kernel. Start at the top left, where the packet arrives, and follow where the routing decision sends a packet addressed to this machine and a packet it passes on.',
        ),
        dHowto(bi('Кнопка «Что добавляет kube-proxy» показывает цепочки, которые kube-proxy дописывает в таблицу nat.', 'The “What kube-proxy adds” button shows the chains kube-proxy adds to the nat table.')),
      ),
    ),
    ...look(
      'deep.packet',
      bi(
        'Схема ниже показывает путь одного пакета от `curl` в пространстве имён `red` до сервера в интернете и обратно. Пакет нарисован конвертом с адресами отправителя и получателя; начните слева, в `red`, и следите, в каком месте адрес на конверте меняется.',
        'The diagram below shows the path of one packet from `curl` in the namespace `red` to a server on the internet and back. The packet is drawn as an envelope with the sender’s and the recipient’s addresses; start on the left, in `red`, and watch where the address on the envelope changes.',
      ),
      bi(
        'Выберите, куда отправить пакет, и нажмите «Проиграть». Отметка NAT меняет адрес отправителя, а значок стетоскопа на интерфейсе показывает, что увидел бы там tcpdump. Переключатели «Сломать» выключают по одному звену цепочки, и схема показывает, на каком шаге пакет остановился и каким инструментом это заметить.',
        'Choose where to send the packet and press “Play”. The NAT stamp changes the sender’s address, and the stethoscope icon on an interface shows what tcpdump would see there. The “Break” switches turn off one link of the chain at a time, and the diagram shows at which step the packet stopped and which tool would notice it.',
      ),
    ),
    step('try-conntrack', NET_LAB, ['conntrack'], { levels: ['experienced'] }),
    ...more(step('try-netem', NET_LAB, ['netem'])),
    quiz('quiz-path', 'deep.q.net-path', 'deep.q.net-masq'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Пара veth — это кабель между пространством имён контейнера и хостом, мост — коммутатор на хосте, к которому подключены вторые концы кабелей, а адрес моста служит контейнерам шлюзом. Чтобы контейнер вышел в интернет, хост должен пересылать пакеты, цепочка FORWARD должна их пропускать, а NAT должен подменять адрес отправителя; conntrack возвращает ответы по адресу. Так устроены `docker0` в Docker и `cni0` в простом сетевом модуле Kubernetes.',
        'A veth pair is a cable between the container’s namespace and the host, a bridge is a switch on the host that the second ends of the cables plug into, and the bridge’s address serves the containers as their gateway. For a container to reach the internet, the host has to forward packets, the FORWARD chain has to let them through, and NAT has to replace the sender’s address; conntrack brings the replies back to the right address. This is how `docker0` works in Docker and `cni0` in a simple Kubernetes network plugin.',
      ),
    },
  ],
};
