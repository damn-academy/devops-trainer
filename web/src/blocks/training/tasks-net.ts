// Tasks of lesson 6 «Сеть контейнера: пара veth, мост и NAT» (text-3.ru.md,
// deep.net · try). Two machines: `host` (lab-deep), where the learner builds
// red and blue on br-lab, and the lab's outside host (`outside: true`, OUTSIDE_IP
// 10.0.0.1), which answers `hello from outside, you came from <ip>`: it names
// the host's address 10.0.0.11 only when the source rewrite works. The same goals run as
// steps of the theory lesson and as the trainer lesson training.net.

import { bi } from '../../core/i18n';
import type { Facts } from '../../core/types';
import { anyOut, cameFrom, deepLab, HOST_IP, hostMachine, NET_SETUP, ok, out, OUTSIDE_IP, subLab, tag, type DeepGoal } from './lab';

const man = (name: string, sec: number) => ({ url: `https://man7.org/linux/man-pages/man${sec}/${name}.${sec}.html`, label: `${name}(${sec})` });

/** One round trip of everything the network goals read about the host's state (no pings). */
const STATE = [
  `echo "@netns $(ip netns list 2>/dev/null | cut -d' ' -f1 | tr '\\n' ' ')"`,
  `echo "@br $(ip -d -o link show br-lab 2>/dev/null)"`,
  `echo "@braddr $(ip -o -4 addr show dev br-lab 2>/dev/null | tr '\\n' ' ')"`,
  `echo "@redbr $(ip -o link show veth-red-br 2>/dev/null)"`,
  `echo "@bluebr $(ip -o link show veth-blue-br 2>/dev/null)"`,
  `echo "@redlink $(ip -n red -o link show veth-red 2>/dev/null)"`,
  `echo "@redaddr $(ip -n red -o -4 addr 2>/dev/null | tr '\\n' ' ')"`,
  `echo "@redroute $(ip -n red route 2>/dev/null | tr '\\n' ';')"`,
  `echo "@bluelink $(ip -n blue -o link show veth-blue 2>/dev/null)"`,
  `echo "@blueaddr $(ip -n blue -o -4 addr 2>/dev/null | tr '\\n' ' ')"`,
  `echo "@fwd $(cat /proc/sys/net/ipv4/ip_forward)"`,
  `echo "@nat $(iptables -t nat -S POSTROUTING 2>/dev/null | tr '\\n' ';')"`,
  `echo "@qdisc $(tc qdisc show dev veth-red-br 2>/dev/null | tr '\\n' ';')"`,
].join('\n');

const up = (line: string) => /[<,]UP[,>]/.test(line);
const s = (f: Facts, t: string) => tag(f, 'net', t);
const masq = (f: Facts) => /MASQUERADE/.test(s(f, 'nat')) && /10\.200\.0\.0\/24/.test(s(f, 'nat'));
/** Average round trip in ms from a ping summary, busybox ("round-trip min/avg/max = 100.1/100.4/100.9 ms") or iputils ("rtt min/avg/max/mdev = …"). */
export const rttAvg = (text: string): number => Number(/=\s*[\d.]+\/([\d.]+)\//.exec(text)?.[1] ?? 0);

export const NET_TASKS: DeepGoal[] = [
  {
    id: 'empty',
    prompt: bi(
      'Создайте сетевое пространство имён `red` командой `ip netns add red` и посмотрите, какие интерфейсы в нём есть: `ip -netns red -brief link`.',
      'Create the network namespace `red` with `ip netns add red` and see which interfaces it has: `ip -netns red -brief link`.',
    ),
    reads: ['net'],
    term: true,
    check: { when: (f) => /(^|\s)red(\s|$)/.test(s(f, 'netns')) && anyOut(f, /^lo\s+DOWN\b|\d+: lo: <LOOPBACK>/m) },
    chips: 'ip netns add red',
    docRef: man('ip-netns', 8),
  },
  {
    id: 'bridge',
    prompt: bi('Создайте на хосте мост `br-lab` с адресом `10.200.0.1/24` и включите его.', 'Create the bridge `br-lab` on the host with the address `10.200.0.1/24` and bring it up.'),
    reads: ['net'],
    check: {
      when: (f) => /\bbridge\b/.test(s(f, 'br')) && up(s(f, 'br')) && /10\.200\.0\.1\/24/.test(s(f, 'braddr')),
      fail: [
        { if: (f) => /\bbridge\b/.test(s(f, 'br')) && !/10\.200\.0\.1\/24/.test(s(f, 'braddr')), say: bi('У моста `br-lab` пока нет адреса `10.200.0.1/24`.', 'The bridge `br-lab` has no address `10.200.0.1/24` yet.') },
        { if: (f) => /\bbridge\b/.test(s(f, 'br')) && !up(s(f, 'br')), say: bi('Мост `br-lab` создан, но выключен.', 'The bridge `br-lab` exists but is down.') },
      ],
    },
    docRef: man('ip-link', 8),
    hints: { H2: bi('`ip link add br-lab type bridge && ip addr add 10.200.0.1/24 dev br-lab && ip link set br-lab up`', '`ip link add br-lab type bridge && ip addr add 10.200.0.1/24 dev br-lab && ip link set br-lab up`') },
  },
  {
    id: 'cable',
    prompt: bi(
      'Создайте пару veth: конец `veth-red` перенесите в `red`, а конец `veth-red-br` подключите к мосту и включите.',
      'Create a veth pair: move the end `veth-red` into `red`, and attach the end `veth-red-br` to the bridge and bring it up.',
    ),
    reads: ['net'],
    check: {
      when: (f) => s(f, 'redlink').includes('veth-red') && /master br-lab/.test(s(f, 'redbr')) && up(s(f, 'redbr')),
      fail: [
        { if: (f) => !!s(f, 'redbr') && !/master br-lab/.test(s(f, 'redbr')), say: bi('Конец `veth-red-br` не подключён к мосту `br-lab`.', 'The end `veth-red-br` is not attached to the bridge `br-lab`.') },
        { if: (f) => /master br-lab/.test(s(f, 'redbr')) && !up(s(f, 'redbr')), say: bi('Конец `veth-red-br` подключён к мосту, но выключен.', 'The end `veth-red-br` is attached to the bridge but is down.') },
      ],
    },
    docRef: man('veth', 4),
    hints: { H2: bi('`ip link add veth-red type veth peer name veth-red-br && ip link set veth-red netns red && ip link set veth-red-br master br-lab && ip link set veth-red-br up`', '`ip link add veth-red type veth peer name veth-red-br && ip link set veth-red netns red && ip link set veth-red-br master br-lab && ip link set veth-red-br up`') },
  },
  {
    id: 'inside',
    prompt: bi(
      'Внутри `red` дайте интерфейсу `veth-red` адрес `10.200.0.2/24`, включите его и `lo`, пропишите маршрут по умолчанию через `10.200.0.1` и проверьте связь с мостом: `ip netns exec red ping -c 2 10.200.0.1`.',
      'Inside `red`, give the interface `veth-red` the address `10.200.0.2/24`, bring it and `lo` up, add a default route via `10.200.0.1` and check the link to the bridge: `ip netns exec red ping -c 2 10.200.0.1`.',
    ),
    reads: ['net', 'gw'],
    check: {
      when: (f) => ok(f, 'gw') && /default via 10\.200\.0\.1\b/.test(s(f, 'redroute')),
      fail: [
        { if: (f) => !/10\.200\.0\.2\/24/.test(s(f, 'redaddr')), say: bi('Внутри `red` нет адреса `10.200.0.2/24`.', 'There is no address `10.200.0.2/24` inside `red`.') },
        { if: (f) => !up(s(f, 'redlink')), say: bi('Интерфейс `veth-red` внутри `red` выключен.', 'The interface `veth-red` inside `red` is down.') },
        { if: (f) => ok(f, 'gw'), say: bi('Мост отвечает, но внутри `red` нет маршрута по умолчанию через `10.200.0.1`.', 'The bridge answers, but there is no default route via `10.200.0.1` inside `red`.') },
      ],
    },
  },
  {
    id: 'blue',
    prompt: bi(
      'Повторите для `blue` то, что делали для `red`: кабель к мосту и адрес внутри, на этот раз `10.200.0.3/24`. Затем проверьте, что `red` пингует `blue`.',
      'Repeat for `blue` what you did for `red`: the cable to the bridge and the address inside, this time `10.200.0.3/24`. Then check that `red` can ping `blue`.',
    ),
    reads: ['net', 'blue'],
    check: {
      when: (f) => /10\.200\.0\.3\/24/.test(s(f, 'blueaddr')) && ok(f, 'blue'),
      fail: [
        { if: (f) => !/(^|\s)blue(\s|$)/.test(s(f, 'netns')), say: bi('Пространства имён `blue` пока нет: `ip netns add blue`.', 'There is no namespace `blue` yet: `ip netns add blue`.') },
        { if: (f) => !/master br-lab/.test(s(f, 'bluebr')) || !up(s(f, 'bluebr')), say: bi('Конец `veth-blue-br` не подключён к мосту `br-lab` или выключен.', 'The end `veth-blue-br` is not attached to `br-lab` or is down.') },
        { if: (f) => !up(s(f, 'bluelink')), say: bi('Интерфейс `veth-blue` внутри `blue` выключен.', 'The interface `veth-blue` inside `blue` is down.') },
      ],
    },
  },
  {
    id: 'nat',
    prompt: bi(
      `Выпустите \`red\` во внешнюю сеть: включите пересылку и добавьте правило MASQUERADE для сети \`10.200.0.0/24\`. Проверьте командой \`ip netns exec red curl -s http://${OUTSIDE_IP}\`.`,
      `Give \`red\` access to the outside network: turn on forwarding and add a MASQUERADE rule for the network \`10.200.0.0/24\`. Check with \`ip netns exec red curl -s http://${OUTSIDE_IP}\`.`,
    ),
    reads: ['net', 'web'],
    check: {
      when: (f) => s(f, 'fwd') === '1' && masq(f) && cameFrom(out(f, 'web')) === HOST_IP,
      fail: [
        { if: (f) => s(f, 'fwd') !== '1', say: bi('Хост не пересылает пакеты: в `net.ipv4.ip_forward` записан 0.', 'The host does not forward packets: `net.ipv4.ip_forward` is 0.') },
        { if: (f) => !masq(f), say: bi('В цепочке POSTROUTING таблицы nat нет правила MASQUERADE для `10.200.0.0/24`, поэтому запрос уходит с адресом `10.200.0.2`, и ответ не возвращается.', 'There is no MASQUERADE rule for `10.200.0.0/24` in the nat POSTROUTING chain, so the request leaves with the address `10.200.0.2` and the reply does not come back.') },
      ],
    },
    chips: 'sysctl -w net.ipv4.ip_forward=1',
    docRef: { url: 'https://man7.org/linux/man-pages/man8/iptables-extensions.8.html', label: 'iptables-extensions(8) · MASQUERADE' },
  },
  {
    id: 'conntrack',
    prompt: bi(
      `Пока идёт \`ip netns exec red ping ${OUTSIDE_IP}\`, посмотрите запись о подмене адреса командой \`conntrack -L\`.`,
      `While \`ip netns exec red ping ${OUTSIDE_IP}\` is running, look at the record of the address rewrite with \`conntrack -L\`.`,
    ),
    term: true,
    check: { when: (f) => anyOut(f, /src=10\.200\.0\.2\b/) },
    docRef: { url: 'https://conntrack-tools.netfilter.org/manual.html', label: 'conntrack-tools' },
  },
  {
    id: 'netem',
    prompt: bi(
      'Добавьте на конец кабеля `veth-red-br` задержку 100 мс командой `tc qdisc add dev veth-red-br root netem delay 100ms` и измерьте ping из `red` до `blue`. Каким стало время ответа?',
      'Add a 100 ms delay on the cable end `veth-red-br` with `tc qdisc add dev veth-red-br root netem delay 100ms`, and measure the ping from `red` to `blue`. What is the reply time now?',
    ),
    reads: ['net', 'rtt'],
    check: {
      when: (f) => /netem/.test(s(f, 'qdisc')) && rttAvg(out(f, 'rtt')) >= 90,
    },
    explain: bi(
      'Среднее время ответа стало около 100 мс, хотя до этого было меньше миллисекунды. Очередь netem задерживает пакеты, которые выходят из `veth-red-br` в сторону `red`, а это ответы от `blue`, поэтому каждый обмен удлиняется на одну задержку. Так на стенде изображают медленную сеть между сервисами.',
      'The average reply time is now about 100 ms, while before it was under a millisecond. The netem queue delays the packets that leave `veth-red-br` towards `red`, and those are the replies from `blue`, so every exchange gets longer by one delay. This is how a slow network between services is imitated on a test setup.',
    ),
    docRef: man('tc-netem', 8),
  },
];

export const NET_PROBES = [
  { id: 'net', on: 'host', cmd: STATE },
  { id: 'gw', on: 'host', cmd: 'ip netns exec red ping -c1 -W2 10.200.0.1' },
  { id: 'blue', on: 'host', cmd: 'ip netns exec red ping -c1 -W2 10.200.0.3' },
  { id: 'web', on: 'host', cmd: `ip netns exec red curl -s -m5 http://${OUTSIDE_IP}/` },
  { id: 'rtt', on: 'host', cmd: 'ip netns exec red ping -c3 -W2 10.200.0.3 | tail -n 1' },
];

export const NET_LAB = deepLab({
  id: 'net',
  machines: [hostMachine(bi('хост', 'the host'))],
  outside: true,
  probes: NET_PROBES,
  tasks: NET_TASKS,
});

/** The trainer's main lab: every goal but the experienced-level one. */
export const NET_MAIN = subLab(NET_LAB, 'net-main', ['empty', 'bridge', 'cable', 'inside', 'blue', 'nat', 'netem']);

/** The trainer's experienced-level lab: the network of steps 1–6 is already built. */
export const CONNTRACK_LAB = subLab(NET_LAB, 'net-conntrack', ['conntrack'], { autostart: false, setup: NET_SETUP });
