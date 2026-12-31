// Lesson 19.2 «Маршрутизация» (csintro.routing): routers and routing tables
// shown by the scene «Таблицы маршрутов» on the same weather network as the
// terminal, finding where a packet stops with traceroute from the station,
// adding the missing route on r1 (the fault r1-no-route of net.ts, judged by
// a ping probe from the station), and next_hop in Python. TCP, HTTP and DNS
// are not named yet.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem, Section } from '../../../core/types';
import { code, mcq, options, quiz, text } from '../shared';
import { R } from '../m17/refs';
import { NET, PROBE_PING, weatherLab } from './net';
import { NEXT_HOP } from './tasks';

export const received = (f: Facts, id: string): number => ((f as unknown as { reach?: Record<string, { received?: number }> }).reach?.[id]?.received ?? 0);

/** Whether `machine` has a route to `dst` in the facts of the terminal. */
export const hasRoute = (f: Facts, machine: string, dst: string): boolean =>
  ((f as unknown as { net?: { routes?: { machine: string; dst: string }[] } }).net?.routes ?? []).some((r) => r.machine === machine && r.dst === dst);

export const L2_QUIZ: QuizItem[] = [
  mcq('csintro.m19.q2-trace', bi('`traceroute -n 203.0.113.10` со станции напечатала строку `1  192.0.2.1`, а дальше только звёздочки `* * *`. Где искать неисправность в первую очередь?', '`traceroute -n 203.0.113.10` from the station printed the line `1  192.0.2.1` and after it only stars `* * *`. Where should you look for the fault first?'),
    options(
      [bi('За первым маршрутизатором 192.0.2.1: дальше него пакеты или ответы не проходят', 'Beyond the first router 192.0.2.1: packets or replies do not get past it'), bi('Первый шаг отвечает, значит, станция и её шлюз в порядке; звёздочки начинаются там, где ответы перестали возвращаться.', 'The first hop answers, so the station and its gateway are fine; the stars begin where replies stopped coming back.')],
      [bi('На самой станции: у неё нет адреса', 'On the station itself: it has no address'), bi('Если бы у станции не было адреса или шлюза, не ответил бы и первый шаг.', 'If the station had no address or gateway, the first hop would not answer either.')],
      [bi('На сервере 203.0.113.10: он выключен', 'On the server 203.0.113.10: it is switched off'), bi('Это возможно, но звёздочки начались сразу после первого шага, и сначала нужно проверить тех, кто стоит раньше сервера.', 'It is possible, but the stars began right after the first hop, and those who stand before the server need checking first.')],
    ), { concepts: ['csintro.routing'] }),
  mcq('csintro.m19.q2-default', bi('Таблица станции: `192.0.2.0/24 dev eth0` и `default via 192.0.2.1`. Куда станция отправит пакет для адреса 198.51.100.7?', 'The station’s table: `192.0.2.0/24 dev eth0` and `default via 192.0.2.1`. Where will the station send a packet for the address 198.51.100.7?'),
    options(
      [bi('Маршрутизатору 192.0.2.1 по строке default', 'To the router 192.0.2.1 by the default row'), bi('Адрес не входит в сеть 192.0.2.0/24, поэтому подходит только строка default.', 'The address is not in the network 192.0.2.0/24, so only the default row fits.')],
      [bi('Прямо в eth0, получателю в своей сети', 'Straight into eth0, to the receiver on its own network'), bi('Так станция поступает только с адресами вида 192.0.2.…', 'The station does this only with addresses of the form 192.0.2.…')],
      [bi('Никуда: строки для 198.51.100.0/24 нет', 'Nowhere: there is no row for 198.51.100.0/24'), bi('Для этого и нужна строка default: она подходит под любой адрес, для которого нет своей строки.', 'This is what the default row is for: it fits any address that has no row of its own.')],
    ), { concepts: ['csintro.routing'] }),
  mcq('csintro.m19.q2-back', bi('После того как на r1 добавили маршрут в сеть серверов, ping со станции всё ещё не получает ответов, а на сервере видно, что запросы приходят. Чего не хватает?', 'After a route to the servers’ network was added on r1, ping from the station still gets no replies, while the server shows that the requests arrive. What is missing?'),
    options(
      [bi('Обратного маршрута в сеть станции у одного из маршрутизаторов на пути', 'A return route to the station’s network on one of the routers on the way'), bi('Запрос дошёл, значит, путь туда есть; ответу нужен путь обратно, и его кто-то не знает.', 'The request arrived, so the way there exists; the reply needs the way back, and someone does not know it.')],
      [bi('Ещё одного маршрута на r1 в сеть серверов', 'One more route on r1 to the servers’ network'), bi('Запросы уже доходят до сервера, значит, путь туда в порядке.', 'The requests already reach the server, so the way there is fine.')],
      [bi('IP-адреса у сервера', 'An IP address on the server'), bi('Без адреса запросы до сервера не дошли бы.', 'Without an address the requests would not reach the server.')],
    ), { concepts: ['csintro.routing'] }),
];

const TRACE: Section = {
  id: 'trace',
  kind: 'terminal',
  step: 'practice',
  machine: 'sim',
  setup: weatherLab({ fault: 'r1-no-route' }),
  intro: bi('Это терминал станции, но в сети что-то сломалось: сводка погоды больше не доходит до сервера. Найдите, где останавливаются пакеты.', 'This is the station’s terminal, but something broke in the network: the weather report no longer reaches the server. Find where the packets stop.'),
  tasks: [{
    id: 'stop',
    prompt: bi(`Выполните \`traceroute -n ${NET.server}\` и найдите маршрутизатор, который отвечает пометкой \`!N\`: так он сообщает, что не знает пути в сеть назначения. Запишите его адрес в файл \`~/stop.txt\`.`, `Run \`traceroute -n ${NET.server}\` and find the router that answers with the mark \`!N\`: this is how it reports that it knows no way to the destination network. Write its address into the file \`~/stop.txt\`.`),
    check: { when: `files['/root/stop.txt'].text~'${NET.r1a}'`, fail: [{ if: `files['/root/stop.txt'].text~'${NET.server}'`, say: bi('Это адрес сервера, до которого пакеты не доходят. Нужен адрес того, кто напечатан в строке с пометкой `!N`.', 'This is the address of the server the packets do not reach. You need the address of the one printed on the line with the mark `!N`.') }] },
    chips: `traceroute -n ${NET.server}`,
    hints: { H1: bi('Флаг `-n` печатает адреса числами. Каждая строка вывода — один шаг пути, а адрес в строке — машина, которая ответила на этом шаге.', 'The flag `-n` prints addresses as numbers. Each line of the output is one hop of the path, and the address on the line is the machine that answered at that hop.') },
    concepts: ['csintro.routing'],
  }],
};

const FIX: Section = {
  id: 'fix',
  kind: 'terminal',
  step: 'practice',
  machine: 'sim',
  setup: weatherLab({ local: 'r1', fault: 'r1-no-route' }, [PROBE_PING]),
  intro: bi(`Вы вошли на маршрутизатор r1. Его таблицу показывает команда \`ip route\`: в ней есть сеть станции и транзитная сеть 198.51.100.0/24, а сети серверов 203.0.113.0/24 нет. Путь в неё ведёт через соседний маршрутизатор r2 с адресом ${NET.r2a}.`, `You are logged in to the router r1. The command \`ip route\` shows its table: it has the station’s network and the transit network 198.51.100.0/24, but not the servers’ network 203.0.113.0/24. The way there leads through the neighbouring router r2 at ${NET.r2a}.`),
  tasks: [{
    id: 'route',
    prompt: bi(`Добавьте r1 маршрут в сеть 203.0.113.0/24 через ${NET.r2a}. Проверка отправит со станции три пакета ping серверу и засчитает задание, когда вернутся все три ответа.`, `Add r1 a route to the network 203.0.113.0/24 via ${NET.r2a}. The check sends three ping packets from the station to the server and passes the task when all three replies come back.`),
    check: {
      when: (f: Facts) => received(f, 'ping') >= 3,
      fail: [{ if: (f: Facts) => hasRoute(f, 'r1', '203.0.113.0/24'), say: bi('Маршрут добавлен, но ответы не возвращаются. Проверьте, что после `via` стоит адрес r2 в транзитной сети, 198.51.100.2.', 'The route is added, but the replies do not come back. Check that the address after `via` is r2’s address on the transit network, 198.51.100.2.') }],
    },
    chips: `ip route add 203.0.113.0/24 via ${NET.r2a}`,
    hints: {
      H1: bi('Строку в таблицу добавляет `ip route add СЕТЬ via СОСЕД`.', 'A row is added to the table with `ip route add NETWORK via NEIGHBOUR`.'),
      H2: bi(`После этого \`traceroute -n ${NET.server}\` с r1 должна дойти до сервера.`, `After that \`traceroute -n ${NET.server}\` from r1 should reach the server.`),
    },
    concepts: ['csintro.routing'],
  }],
};

export const L2: Lesson = {
  id: 'csintro.routing',
  block: 'csintro',
  title: bi('Маршрутизация', 'Routing'),
  summary: bi(
    'Пакет со станции проходит несколько машин, прежде чем попадёт на сервер, и ни одна из них не знает весь путь. Урок объясняет, как маршрутизатор по своей таблице решает, кому передать пакет, и почему маршрут нужен в обе стороны. Вы найдёте сломанное место сети командой traceroute, почините таблицу маршрутизатора и напишете выбор следующего шага на Python.',
    'A packet from the station passes several machines before it reaches the server, and none of them knows the whole path. The lesson explains how a router decides from its table whom to pass a packet to and why a route is needed in both directions. You will find the broken spot in the network with traceroute, fix a router’s table and write the choice of the next hop in Python.'),
  introduces: ['csintro.routing'],
  uses: ['csintro.network', 'csintro.packet', 'csintro.ip-address', 'csintro.protocol', 'csintro.dictionary'],
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.rfc791, R.rfc792, R.rfc1393, R.manTraceroute, R.manIpRoute], en: [R.rfc791, R.rfc792, R.rfc1393, R.manTraceroute, R.manIpRoute] },
  sections: [
    text('hook',
      'В прошлом уроке пакеты шли через промежуточные узлы, и каждый узел знал, куда передать пакет дальше. Теперь разберёмся, откуда он это знает.',
      'In the previous lesson packets went through intermediate nodes, and each node knew where to pass the packet next. Now let us see how it knows.',
      'hook'),
    text('routing',
      'Узлы, которые соединяют сети и передают пакеты из одной в другую, называют маршрутизаторами. У каждого маршрутизатора, как и у любой машины, есть таблица маршрутов: строки вида «пакеты для такой-то сети отдавать такому-то соседу». Получив пакет, маршрутизатор ищет строку, в сеть которой входит адрес получателя, и передаёт пакет соседу из этой строки, а строка `default` подходит под любой адрес, для которого своей строки нет. Выбор пути таким способом называют **маршрутизацией**: весь путь не знает никто, он складывается из решений на каждом шаге.',
      'The nodes that join networks and pass packets from one to another are called routers. Each router, like any machine, has a routing table: rows of the form “packets for such-and-such network go to such-and-such neighbour”. On receiving a packet, the router looks for the row whose network contains the receiver’s address and passes the packet to the neighbour of that row, and the `default` row fits any address that has no row of its own. Choosing a path this way is called **routing**: no one knows the whole path, and it is made of the decisions at each step.',
      'explain'),
    text('routes-intro',
      'В модели станция уже отправила ping серверу через маршрутизаторы r1 и r2. Нажимайте «Шаг вперёд»: на каждой машине подсвечивается строка таблицы, по которой она решает, кому отдать пакет. Когда ответ вернётся, уберите строку из таблицы и посмотрите, что изменится.',
      'In the model the station has already sent a ping to the server through the routers r1 and r2. Press Step forward: on each machine the table row by which it decides whom to give the packet to lights up. Once the reply comes back, remove a row from a table and see what changes.',
      'look'),
    { id: 'routes', kind: 'explainer', step: 'look', explainer: 'csintro.routes' },
    text('routes-meaning',
      'Без строки на r1 пакет остановился на первом же маршрутизаторе, и тот сообщил станции, что сеть недостижима. Без обратной строки на r2 запрос дошёл до сервера, но ответ потерялся по дороге назад, и станция увидела только тишину. Найти такое место помогает программа `traceroute`: она отправляет пакеты с ограниченным числом шагов, и каждый маршрутизатор, на котором шаги кончились, сообщает о себе. Так по очереди отвечают все машины на пути, пока ответы не прекратятся.',
      'Without the row on r1 the packet stopped at the very first router, and it told the station that the network was unreachable. Without the return row on r2 the request reached the server, but the reply was lost on the way back, and the station saw only silence. The program `traceroute` helps find such a spot: it sends packets with a limited number of hops, and every router at which the hops run out reports itself. So all the machines on the path answer in turn until the answers stop.',
      'explain'),
    TRACE,
    FIX,
    text('hop-intro',
      'Теперь сделайте работу маршрутизатора на Python: по таблице и адресу получателя выберите, кому передать пакет.',
      'Now do a router’s work in Python: from the table and the receiver’s address choose whom to pass the packet to.',
      'practice'),
    code('hop', NEXT_HOP, { step: 'practice' }),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
