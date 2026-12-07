// Tasks of the lesson «Service своими руками: адрес, которого нет ни на одном
// интерфейсе» (deep.service-dnat · try). The node of the first lesson with
// three pods started by the plugin: web-1 (10.244.1.2) and web-2 (10.244.1.3)
// answer `hello from <pod>` on port 8080, client (10.244.1.4) has curl. The
// learner makes the address 10.96.0.10 work with DNAT rules laid out like
// kube-proxy's chains, balances it, sees conntrack, meets br_netfilter and
// opens a node port.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, hostMachine, out, tag, type DeepGoal } from '../lab';
import { SVC_SETUP } from './cni';

const VIP = '10.96.0.10';
const STATE = [
  `echo "@nat $(iptables -t nat -S 2>/dev/null | tr '\\n' ';')"`,
  `echo "@brnf $(cat /proc/sys/net/bridge/bridge-nf-call-iptables 2>/dev/null)"`,
  `echo "@vip $(ip -o addr 2>/dev/null | grep -c '${VIP}')"`,
].join('\n');

const s = (f: Facts, t: string) => tag(f, 'svc', t);
const hooked = (f: Facts) => /-A PREROUTING -j LAB-SERVICES/.test(s(f, 'nat')) && /-A OUTPUT -j LAB-SERVICES/.test(s(f, 'nat'));
const names = (text: string) => new Set([...text.matchAll(/hello from (web-[12])/g)].map((m) => m[1]));

/** The rules of one backend chain and the balancing chain, as the hint gives them. */
export const BALANCE = [
  'iptables -t nat -N LAB-SVC-WEB',
  'iptables -t nat -N LAB-SEP-1',
  'iptables -t nat -N LAB-SEP-2',
  'iptables -t nat -A LAB-SEP-1 -p tcp -j DNAT --to-destination 10.244.1.2:8080',
  'iptables -t nat -A LAB-SEP-2 -p tcp -j DNAT --to-destination 10.244.1.3:8080',
  'iptables -t nat -A LAB-SVC-WEB -m statistic --mode random --probability 0.5 -j LAB-SEP-1',
  'iptables -t nat -A LAB-SVC-WEB -j LAB-SEP-2',
];

export const SVC_TASKS: DeepGoal[] = [
  {
    id: 'direct',
    prompt: bi(
      'Из пода `client` обратитесь к каждому из двух веб-подов напрямую по адресу и порту 8080: `10.244.1.2` и `10.244.1.3`.',
      'From pod `client` reach each of the two web pods directly at its address and port 8080: `10.244.1.2` and `10.244.1.3`.',
    ),
    term: true,
    check: { when: (f) => anyOut(f, /hello from web-1/) && anyOut(f, /hello from web-2/) },
    chips: 'ip netns exec client curl -s http://10.244.1.2:8080',
    explain: bi(
      'Оба пода отвечают по своим адресам и называют себя. Клиенту пришлось бы помнить оба адреса и самому решать, к кому идти, а при замене пода адрес сменился бы. Эту задачу и решает сервис.',
      'Both pods answer at their own addresses and name themselves. The client would have to remember both addresses and decide by itself whom to go to, and when a pod is replaced its address changes. That is the problem a Service solves.',
    ),
  },
  {
    id: 'one',
    prompt: bi(
      `Заведите сервисный адрес \`${VIP}\`, которого нет ни на одном интерфейсе. Создайте в таблице \`nat\` цепочку \`LAB-SERVICES\`, подключите её к цепочкам \`PREROUTING\` и \`OUTPUT\` и добавьте в неё правило: пакеты TCP на \`${VIP}\` порт 80 переадресовать на \`10.244.1.2:8080\`. Проверьте с узла: \`curl -s http://${VIP}\`.`,
      `Set up the service address \`${VIP}\`, which no interface has. Create the chain \`LAB-SERVICES\` in the \`nat\` table, hook it into the chains \`PREROUTING\` and \`OUTPUT\`, and add a rule to it: redirect TCP packets for \`${VIP}\` port 80 to \`10.244.1.2:8080\`. Check from the node: \`curl -s http://${VIP}\`.`,
    ),
    reads: ['svc', 'vip'],
    check: {
      when: (f) => hooked(f) && /hello from web-/.test(out(f, 'vip')) && s(f, 'vip') === '0',
      fail: [
        { if: (f) => s(f, 'vip') !== '0', say: bi(`Адрес \`${VIP}\` не нужно назначать интерфейсу: его должны поймать правила, а не интерфейс.`, `There is no need to give \`${VIP}\` to an interface: the rules must catch it, not an interface.`) },
        { if: (f) => !hooked(f), say: bi('Цепочка `LAB-SERVICES` должна вызываться из обеих цепочек: `PREROUTING` для пакетов, которые пришли на узел, и `OUTPUT` для пакетов самого узла.', 'The chain `LAB-SERVICES` must be called from both chains: `PREROUTING` for packets arriving at the node and `OUTPUT` for the node’s own packets.') },
      ],
    },
    hints: {
      H2: bi(
        `\`iptables -t nat -N LAB-SERVICES && iptables -t nat -A PREROUTING -j LAB-SERVICES && iptables -t nat -A OUTPUT -j LAB-SERVICES && iptables -t nat -A LAB-SERVICES -d ${VIP}/32 -p tcp --dport 80 -j DNAT --to-destination 10.244.1.2:8080\``,
        `\`iptables -t nat -N LAB-SERVICES && iptables -t nat -A PREROUTING -j LAB-SERVICES && iptables -t nat -A OUTPUT -j LAB-SERVICES && iptables -t nat -A LAB-SERVICES -d ${VIP}/32 -p tcp --dport 80 -j DNAT --to-destination 10.244.1.2:8080\``,
      ),
    },
    chips: `iptables -t nat -N LAB-SERVICES && iptables -t nat -A PREROUTING -j LAB-SERVICES && iptables -t nat -A OUTPUT -j LAB-SERVICES`,
    docRef: { url: 'https://man7.org/linux/man-pages/man8/iptables-extensions.8.html', label: 'iptables-extensions(8) · DNAT' },
  },
  {
    id: 'balance',
    prompt: bi(
      `Раздайте запросы на оба пода, как это делает kube-proxy: цепочка \`LAB-SVC-WEB\` с вероятностью 0,5 отправляет пакет в цепочку \`LAB-SEP-1\` (DNAT на \`web-1\`), а остальные — в \`LAB-SEP-2\` (DNAT на \`web-2\`). Замените прямое правило в \`LAB-SERVICES\` переходом в \`LAB-SVC-WEB\` и сделайте десяток запросов на \`${VIP}\`.`,
      `Spread the requests over both pods the way kube-proxy does: the chain \`LAB-SVC-WEB\` sends a packet with probability 0.5 to the chain \`LAB-SEP-1\` (DNAT to \`web-1\`) and the rest to \`LAB-SEP-2\` (DNAT to \`web-2\`). Replace the direct rule in \`LAB-SERVICES\` with a jump to \`LAB-SVC-WEB\` and make a dozen requests to \`${VIP}\`.`,
    ),
    reads: ['svc', 'many'],
    check: {
      when: (f) => /-A LAB-SERVICES -d 10\.96\.0\.10\/32 -p tcp -m tcp --dport 80 -j LAB-SVC-WEB/.test(s(f, 'nat')) && /-A LAB-SVC-WEB -m statistic --mode random --probability 0\.5/.test(s(f, 'nat')) && names(out(f, 'many')).size === 2,
      fail: [{ if: (f) => /-j DNAT --to-destination 10\.244\.1\.2:8080/.test(s(f, 'nat').split(';').filter((l) => l.startsWith('-A LAB-SERVICES')).join(';')), say: bi('В `LAB-SERVICES` ещё стоит прямое правило DNAT на `web-1`, и оно срабатывает раньше перехода в `LAB-SVC-WEB`. Удалите его: та же команда с `-D` вместо `-A`.', 'The direct DNAT rule to `web-1` is still in `LAB-SERVICES`, and it matches before the jump to `LAB-SVC-WEB`. Delete it: the same command with `-D` instead of `-A`.') }],
    },
    hints: {
      H1: bi('Сначала создайте три цепочки и их правила, потом удалите старое правило из `LAB-SERVICES` и добавьте переход.', 'First create the three chains and their rules, then delete the old rule from `LAB-SERVICES` and add the jump.'),
      H2: bi(`\`${BALANCE.join(' && ')}\`, затем \`iptables -t nat -D LAB-SERVICES -d ${VIP}/32 -p tcp --dport 80 -j DNAT --to-destination 10.244.1.2:8080 && iptables -t nat -A LAB-SERVICES -d ${VIP}/32 -p tcp --dport 80 -j LAB-SVC-WEB\``, `\`${BALANCE.join(' && ')}\`, then \`iptables -t nat -D LAB-SERVICES -d ${VIP}/32 -p tcp --dport 80 -j DNAT --to-destination 10.244.1.2:8080 && iptables -t nat -A LAB-SERVICES -d ${VIP}/32 -p tcp --dport 80 -j LAB-SVC-WEB\``),
    },
    chips: BALANCE.join(' && '),
    docRef: { url: 'https://man7.org/linux/man-pages/man8/iptables-extensions.8.html', label: 'iptables-extensions(8) · statistic' },
  },
  {
    id: 'conntrack',
    prompt: bi(
      `Найдите в таблице conntrack записи о соединениях с \`${VIP}\`: куда на самом деле ушёл каждый запрос?`,
      `Find the records of connections to \`${VIP}\` in the conntrack table: where did each request really go?`,
    ),
    term: true,
    check: { when: (f) => anyOut(f, /dst=10\.96\.0\.10 .*src=10\.244\.1\.[23] /) },
    chips: `conntrack -L -d ${VIP}`,
    explain: bi(
      `В каждой записи две половины. Первая говорит, как соединение выглядело для клиента: получатель \`${VIP}\`, порт 80. Вторая говорит, от кого ждать ответ: от пода \`10.244.1.2\` или \`10.244.1.3\` с порта 8080. По второй половине ядро узнаёт ответ пода и подставляет в него адрес сервиса.`,
      `Each record has two halves. The first says what the connection looked like to the client: destination \`${VIP}\`, port 80. The second says whom to expect the reply from: the pod \`10.244.1.2\` or \`10.244.1.3\` from port 8080. By the second half the kernel recognises the pod’s reply and puts the service address into it.`,
    ),
  },
  {
    id: 'from-pod',
    prompt: bi(
      `Теперь обратитесь к \`${VIP}\` не с узла, а из пода \`client\`. Запрос зависнет. Включите модуль ядра \`br_netfilter\` и параметр \`net.bridge.bridge-nf-call-iptables\`, и повторите запрос.`,
      `Now reach \`${VIP}\` not from the node but from pod \`client\`. The request hangs. Turn on the kernel module \`br_netfilter\` and the parameter \`net.bridge.bridge-nf-call-iptables\`, and repeat the request.`,
    ),
    reads: ['svc', 'pod'],
    check: {
      when: (f) => s(f, 'brnf') === '1' && /hello from web-/.test(out(f, 'pod')),
      fail: [{ if: (f) => s(f, 'brnf') !== '1', say: bi('Пока мост не отправляет кадры через netfilter, ответ пода клиенту идёт мимо conntrack.', 'While the bridge does not send frames through netfilter, the pod’s reply to the client bypasses conntrack.') }],
    },
    chips: `ip netns exec client curl -s -m 4 http://${VIP}`,
    hints: { H2: bi('`modprobe br_netfilter && sysctl -w net.bridge.bridge-nf-call-iptables=1`', '`modprobe br_netfilter && sysctl -w net.bridge.bridge-nf-call-iptables=1`') },
    explain: bi(
      'Запрос клиента был адресован в чужую сеть, поэтому ушёл на шлюз, в стек узла, и там DNAT переписал получателя на адрес пода. А ответ пода адресован соседу по мосту, и мост передал его сам, не показав netfilter. Адрес отправителя остался адресом пода, клиент ждал ответа от `10.96.0.10` и такой пакет отбросил. С `br_netfilter` мост показывает каждый кадр netfilter, conntrack узнаёт ответ и возвращает в него адрес сервиса.',
      'The client’s request went to a foreign network, so it entered the node’s stack, and there DNAT rewrote the destination to the pod’s address. But the pod’s reply is addressed to a neighbour on the bridge, and the bridge passed it by itself without showing it to netfilter. The source address stayed the pod’s, the client was waiting for a reply from `10.96.0.10` and dropped that packet. With `br_netfilter` the bridge shows every frame to netfilter, conntrack recognises the reply and puts the service address back into it.',
    ),
  },
  {
    id: 'nodeport',
    prompt: bi(
      'Откройте сервис на порту узла: добавьте в `LAB-SERVICES` правило, которое отправляет в `LAB-SVC-WEB` пакеты TCP на порт 30080 любого адреса самого узла. Проверьте из пода `client`: `curl -s http://10.0.0.11:30080`.',
      'Open the service on a node port: add a rule to `LAB-SERVICES` that sends TCP packets to port 30080 of any of the node’s own addresses to `LAB-SVC-WEB`. Check from pod `client`: `curl -s http://10.0.0.11:30080`.',
    ),
    reads: ['svc', 'np'],
    check: { when: (f) => /--dport 30080/.test(s(f, 'nat')) && /hello from web-/.test(out(f, 'np')) },
    chips: 'iptables -t nat -A LAB-SERVICES -p tcp --dport 30080 -m addrtype --dst-type LOCAL -j LAB-SVC-WEB',
    explain: bi(
      'Запрос пришёл на адрес узла `10.0.0.11` и порт 30080, правило с `addrtype` узнало адрес самого узла и отправило пакет в ту же цепочку `LAB-SVC-WEB`, что и запросы на ClusterIP. Проверка из пода заменяет здесь программу вне кластера: пакет приходит на адрес узла так же, как пришёл бы снаружи.',
      'The request came to the node’s address `10.0.0.11` and port 30080, the rule with `addrtype` recognised the node’s own address and sent the packet into the same chain `LAB-SVC-WEB` as the requests to the ClusterIP. The check from a pod stands in here for a program outside the cluster: the packet reaches the node’s address just as it would from outside.',
    ),
    hints: { H2: bi('`iptables -t nat -A LAB-SERVICES -p tcp --dport 30080 -m addrtype --dst-type LOCAL -j LAB-SVC-WEB`', '`iptables -t nat -A LAB-SERVICES -p tcp --dport 30080 -m addrtype --dst-type LOCAL -j LAB-SVC-WEB`') },
  },
];

export const SVC_PROBES = [
  { id: 'svc', on: 'host', cmd: STATE },
  { id: 'vip', on: 'host', cmd: `curl -s -m3 http://${VIP}` },
  { id: 'many', on: 'host', cmd: `for i in 1 2 3 4 5 6 7 8 9 10 11 12; do curl -s -m3 http://${VIP}; done` },
  { id: 'pod', on: 'host', cmd: `ip netns exec client curl -s -m4 http://${VIP}` },
  { id: 'np', on: 'host', cmd: 'ip netns exec client curl -s -m4 http://10.0.0.11:30080' },
];

export const SVC_LAB = deepLab({
  id: 'm05-svc',
  machines: [hostMachine(bi('узел кластера с тремя подами', 'a cluster node with three pods'), SVC_SETUP)],
  probes: SVC_PROBES,
  tasks: SVC_TASKS,
});

