// Homework 3 «Сеть не работает: найдите четыре поломки» (text-3.ru.md,
// deep.m01.lab-netdebug).
//
// Platform contract (scripts/lab-deep/lab-break, `lab-break net`), run once in
// the setup so that the learner gets the broken scene:
// - network namespaces shop (eth0 10.210.0.2/24) and db (eth0 10.210.0.3/32,
//   the wrong mask) on the bridge br-shop 10.210.0.1/24, host ends of the
//   cables shop-br and db-br;
// - the four breaks: ip_forward=0, db-br is down, shop has no default route,
//   db's mask is /32; the MASQUERADE rule `-s 10.210.0.0/24 ! -o br-shop` is
//   right;
// - the baseline in /var/lib/lab-break/net: `netns.shop=<inode>`,
//   `netns.db=<inode>`, `br-shop=<ifindex>`, `shop-br=`, `db-br=`. Running
//   `lab-break net` again rebuilds the scene and the baseline together.
// The lab's outside host (10.0.0.1, `outside: true`) answers HTTP with
// `hello from outside, you came from <ip>`, so 10.0.0.11 there proves that the request left through the host's NAT.

import { bi, type Bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { S, src } from '../sources';
import { HOST, HOST_IP, OUTSIDE_IP, cameFrom, deepLab, hostMachine, ok, out, tag, type DeepGoal } from '../lab';
import { lab, practiceLesson } from '../practice';

const SHOP = 'shop';
const DB_IP = '10.210.0.3';
const BASELINE = '/var/lib/lab-break/net';
const NOTES = '/root/netdebug.txt';
/** The objects that must keep their identity: namespaces by inode, links by ifindex. */
const KEPT = ['netns.shop', 'netns.db', 'br-shop'];

const PROBES: LabProbe[] = [
  { id: 'ext', on: HOST, cmd: `ip netns exec ${SHOP} wget -qO- -T 3 http://${OUTSIDE_IP}/` },
  { id: 'db', on: HOST, cmd: `ip netns exec ${SHOP} ping -c1 -W2 ${DB_IP}` },
  {
    id: 'same',
    on: HOST,
    cmd: `[ -s ${BASELINE} ] || { echo "@nobase"; exit 1; }
now() { case "$1" in netns.*) stat -L -c %i /run/netns/\${1#netns.} 2>/dev/null;; *) cat /sys/class/net/$1/ifindex 2>/dev/null;; esac; }
for k in ${KEPT.join(' ')}; do
  was=$(sed -n "s/^$k=//p" ${BASELINE}); is=$(now $k)
  [ "$was" = "$is" ] && echo "@same $k" || echo "@new $k"
done`,
  },
  { id: 'notes', on: HOST, cmd: `echo "@lines $(grep -c '[^[:space:]]' ${NOTES} 2>/dev/null || echo 0)"` },
];

const renewed = (f: Facts): string[] => [...out(f, 'same').matchAll(/^@new (\S+)$/gm)].map((m) => m[1]);
const kept = (f: Facts): boolean => ok(f, 'same') && KEPT.every((k) => new RegExp(`^@same ${k.replace('.', '\\.')}$`, 'm').test(out(f, 'same')));
const say = (ru: string, en: string): Bi => bi(ru, en);

const RECREATED = {
  if: (f: Facts) => renewed(f).length > 0,
  say: say(
    'Пространство имён или мост пересоздан: по условию поломки нужно исправить в существующих объектах. Команда `lab-break net` вернёт исходную сцену.',
    'A namespace or the bridge was created anew: the task asks you to fix the breaks in the existing objects. The command `lab-break net` brings the original scene back.',
  ),
};

export const NETDEBUG_TASKS: DeepGoal[] = [
  {
    id: 'ext',
    prompt: bi('Запрос из `shop` во внешнюю сеть проходит и получает ответ.', 'A request from `shop` to the outside network goes through and gets a reply.'),
    reads: ['ext', 'same'],
    check: {
      when: (f) => cameFrom(out(f, 'ext')) === HOST_IP,
      fail: [
        RECREATED,
        {
          if: (f) => !!cameFrom(out(f, 'ext')) && cameFrom(out(f, 'ext')) !== HOST_IP,
          say: say(`Ответ пришёл, но внешний сервер увидел адрес отправителя, а не адрес хоста ${HOST_IP}: запрос ушёл без NAT.`, `An answer came, but the outside server saw the sender’s own address, not the host’s ${HOST_IP}: the request left without NAT.`),
        },
      ],
    },
    hints: {
      H1: bi('Идите по пути пакета из урока о сети и проверяйте каждое звено своим инструментом.', 'Follow the packet’s path from the networking lesson and check every link with its own tool.'),
      H2: bi('`tcpdump` на конце кабеля, на мосту и на внешнем интерфейсе показывает, где пакет пропал.', '`tcpdump` on the end of the cable, on the bridge and on the outside interface shows where the packet got lost.'),
    },
  },
  {
    id: 'db',
    prompt: bi('Из `shop` проходит ping до `db` по адресу `10.210.0.3`.', 'A ping from `shop` reaches `db` at `10.210.0.3`.'),
    reads: ['db', 'same'],
    check: { when: (f) => ok(f, 'db'), fail: [RECREATED] },
    hints: {
      H1: bi('Идите по пути пакета из урока о сети и проверяйте каждое звено своим инструментом.', 'Follow the packet’s path from the networking lesson and check every link with its own tool.'),
      H2: bi('`tcpdump` на конце кабеля, на мосту и на внешнем интерфейсе показывает, где пакет пропал.', '`tcpdump` on the end of the cable, on the bridge and on the outside interface shows where the packet got lost.'),
    },
  },
  {
    id: 'kept',
    prompt: bi('Пространства имён `shop` и `db` и мост `br-shop` остались теми же, что создала команда `lab-break net`: вы их исправили, а не создали заново.', 'The namespaces `shop` and `db` and the bridge `br-shop` are the same ones that `lab-break net` created: you fixed them rather than creating them anew.'),
    reads: ['same'],
    after: true,
    check: {
      when: kept,
      fail: [
        RECREATED,
        { if: (f) => /^@nobase/m.test(out(f, 'same')), say: say('Сцены `lab-break net` на машине нет: запустите `lab-break net`.', 'There is no `lab-break net` scene on the machine: run `lab-break net`.') },
      ],
    },
  },
  {
    id: 'notes',
    prompt: bi('В файле `/root/netdebug.txt` не меньше четырёх непустых строк, по одной на каждую найденную поломку.', 'The file `/root/netdebug.txt` has at least four non-empty lines, one for each break you found.'),
    reads: ['notes'],
    check: {
      when: (f) => Number(tag(f, 'notes', 'lines')) >= 4,
      fail: [
        {
          if: (f) => Number(tag(f, 'notes', 'lines')) < 4,
          say: say('В файле `/root/netdebug.txt` пока меньше четырёх непустых строк: по строке на каждую поломку.', 'The file `/root/netdebug.txt` has fewer than four non-empty lines so far: one line for every break.'),
        },
      ],
    },
  },
];

export const NETDEBUG_LAB = deepLab({
  id: 'hw.netdebug',
  machines: [hostMachine(bi('хост', 'the host'), ['lab-break net >/dev/null'])],
  outside: true,
  probes: PROBES,
  tasks: NETDEBUG_TASKS,
});

export const hwNetdebug = practiceLesson({
  id: 'deep.m01.lab-netdebug',
  summary: bi(
    'Сеть из двух пространств имён и моста сломана в четырёх местах: найдите поломки и исправьте их, ничего не пересоздавая.',
    'A network of two namespaces and a bridge is broken in four places: find the breaks and fix them without creating anything anew.',
  ),
  title: bi('Сеть не работает: найдите четыре поломки', 'The network is down: find four breaks'),
  minutes: 55,
  theory: { slug: 'net', title: bi('Сеть контейнера: пара veth, мост и NAT', 'The container’s network: a veth pair, a bridge and NAT') },
  intro: bi(
    'Команда `lab-break net` строит на машине сеть из пространств имён `shop` и `db` и моста `br-shop` и ломает её в нескольких местах. Владелец жалуется на две вещи: из `shop` не открывается внешний адрес, а `shop` не может достучаться до `db` по адресу `10.210.0.3`. Найдите и исправьте все поломки, ничего не пересоздавая с нуля, и запишите в файл `/root/netdebug.txt` по строке на каждую поломку: что было не так и какой командой вы это обнаружили.',
    'The command `lab-break net` builds a network on the machine from the namespaces `shop` and `db` and the bridge `br-shop`, and breaks it in several places. The owner complains about two things: an outside address does not open from `shop`, and `shop` cannot reach `db` at `10.210.0.3`. Find and fix all the breaks without recreating anything from scratch, and write one line per break into the file `/root/netdebug.txt`: what was wrong and which command showed it to you.',
  ),
  sources: src([S.veth, S.ipNetns, S.netNs, S.conntrack, S.tcNetem], [S.ruNatWiki, S.veth, S.ipNetns, S.netNs]),
  sections: [lab('lab', NETDEBUG_LAB)],
});
