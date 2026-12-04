// Homework lab deep.m05.lab-podnet (lab m05-podnet, real machine): the two
// nodes of lesson 2 joined by VXLAN and broken in four places: node2's tunnel
// has network number 43, node1 does not forward, pod-c has no default route,
// pod-a's MTU ignores the tunnel. The learner fixes them without recreating
// the pods.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { src } from '../sources';
import { N } from './sources';
import { HOST, deepLab, hostMachine, ok, out, tag, type DeepGoal } from '../lab';
import { lab, practiceLesson } from '../practice';
import { NODES_SETUP } from './cni';
import { tunnel } from './tasks-nodes';

const NOTES = '/root/podnet.txt';
const PODS = ['pod-a', 'pod-b', 'pod-c'];

/** The scene: the tunnel of lesson 2, then four breaks; the inodes of the pods' namespaces are kept as a baseline. */
export const PODNET_SETUP: string[] = [
  ...NODES_SETUP,
  tunnel(1),
  tunnel(2).replace('id 42', 'id 43'),
  'ip netns exec node1 sysctl -qw net.ipv4.ip_forward=0',
  'ip -n pod-c route del default',
  `mkdir -p /var/lib/lab-break && for p in ${PODS.join(' ')}; do echo "$p=$(stat -L -c %i /run/netns/$p)"; done > /var/lib/lab-break/podnet`,
];

const PROBES: LabProbe[] = [
  { id: 'ac', on: HOST, cmd: 'ip netns exec pod-a ping -c1 -W2 10.244.2.2' },
  { id: 'big', on: HOST, cmd: 'ip netns exec pod-a ping -c1 -W2 -M do -s 1422 10.244.2.2' },
  {
    id: 'state',
    on: HOST,
    cmd: [
      `for p in ${PODS.join(' ')}; do was=$(sed -n "s/^$p=//p" /var/lib/lab-break/podnet); is=$(stat -L -c %i /run/netns/$p 2>/dev/null); [ -n "$was" ] && [ "$was" = "$is" ] && echo "@same $p" || echo "@new $p"; done`,
      `echo "@r1 $(ip -n node1 route 2>/dev/null | tr '\\n' ';')"`,
      `echo "@r2 $(ip -n node2 route 2>/dev/null | tr '\\n' ';')"`,
      `for p in pod-a pod-c; do echo "@mtu-$p $(ip -n $p -o link show eth0 2>/dev/null | sed -n 's/.* mtu \\([0-9]*\\) .*/\\1/p')"; done`,
      `echo "@lines $(grep -c '[^[:space:]]' ${NOTES} 2>/dev/null || echo 0)"`,
    ].join('\n'),
  },
];

const s = (f: Facts, t: string) => tag(f, 'state', t);
const kept = (f: Facts) => PODS.every((p) => new RegExp(`^@same ${p}$`, 'm').test(out(f, 'state')));
const tunnelled = (f: Facts) => /10\.244\.2\.0\/24 via \S+ dev vxlan0/.test(s(f, 'r1')) && /10\.244\.1\.0\/24 via \S+ dev vxlan0/.test(s(f, 'r2'));
const small = (f: Facts) => ['pod-a', 'pod-c'].every((p) => Number(s(f, `mtu-${p}`)) > 0 && Number(s(f, `mtu-${p}`)) <= 1450);
const RECREATED = {
  if: (f: Facts) => !kept(f),
  say: bi('Пространство имён пода создано заново: по условию поды нужно починить, не пересоздавая их.', 'A pod’s namespace was created anew: the task asks you to fix the pods without recreating them.'),
};
const HINTS = {
  H1: bi('Идите по пути пакета из урока: под, мост узла, пересылка узла, туннель, второй узел, под, и обратно.', 'Follow the packet’s path from the lesson: the pod, the node’s bridge, the node’s forwarding, the tunnel, the second node, the pod, and back.'),
  H2: bi('`tcpdump` на `cni0`, `vxlan0` и `eth0` каждого узла показывает, где пакет пропал.', '`tcpdump` on `cni0`, `vxlan0` and `eth0` of each node shows where the packet got lost.'),
};

export const PODNET_TASKS: DeepGoal[] = [
  {
    id: 'ac',
    prompt: bi('Под `pod-a` на узле `node1` получает ответ на ping от пода `pod-c` на узле `node2`, и пакеты между узлами идут через туннель VXLAN.', 'Pod `pod-a` on node `node1` gets a ping reply from pod `pod-c` on node `node2`, and the packets between the nodes go through the VXLAN tunnel.'),
    reads: ['ac', 'state'],
    check: {
      when: (f) => ok(f, 'ac') && tunnelled(f) && kept(f),
      fail: [RECREATED, { if: (f) => ok(f, 'ac') && !tunnelled(f), say: bi('Ping проходит, но не через туннель: маршруты к подсетям подов должны вести через `vxlan0`.', 'The ping passes, but not through the tunnel: the routes to the pod subnets must lead through `vxlan0`.') }],
    },
    hints: HINTS,
  },
  {
    id: 'big',
    prompt: bi('Большие пакеты подов `pod-a` и `pod-c` помещаются в туннель: MTU их интерфейсов учитывает обёртку, и ping размером 1422 байта с запретом дробления проходит.', 'Large packets of pods `pod-a` and `pod-c` fit into the tunnel: the MTU of their interfaces allows for the wrapping, and a ping of 1422 bytes with the DF bit set passes.'),
    reads: ['big', 'state'],
    check: {
      when: (f) => ok(f, 'big') && small(f) && kept(f),
      fail: [RECREATED, { if: (f) => !small(f), say: bi('Ping проходит, но интерфейсы подов по-прежнему считают, что могут отправлять 1500 байт: большие пакеты TCP в туннель не поместятся.', 'The ping passes, but the pods’ interfaces still think they may send 1500 bytes: large TCP packets will not fit into the tunnel.') }],
    },
    hints: HINTS,
  },
  {
    id: 'notes',
    prompt: bi('В файле `/root/podnet.txt` по строке на каждую найденную поломку: что было не так и какой командой вы это увидели.', 'The file `/root/podnet.txt` has one line per break you found: what was wrong and which command showed it to you.'),
    reads: ['state'],
    check: {
      when: (f) => Number(s(f, 'lines')) >= 4,
      fail: [{ if: (f) => Number(s(f, 'lines')) < 4, say: bi('В файле `/root/podnet.txt` пока меньше четырёх непустых строк, а поломок четыре.', 'The file `/root/podnet.txt` has fewer than four non-empty lines so far, and there are four breaks.') }],
    },
  },
];

export const PODNET_LAB = deepLab({
  id: 'm05-podnet',
  machines: [hostMachine(bi('два узла кластера в одной машине', 'two cluster nodes in one machine'), PODNET_SETUP)],
  probes: PROBES,
  tasks: PODNET_TASKS,
});

const NODES_TITLE = bi('Поды на разных узлах: маршруты, VXLAN и MTU', 'Pods on different nodes: routes, VXLAN and MTU');

export const labPodnet: Lesson = practiceLesson({
  id: 'deep.m05.lab-podnet',
  summary: bi('Туннель VXLAN между двумя узлами сломан в четырёх местах, и поды разных узлов не видят друг друга. Нужно найти и исправить поломки, не пересоздавая поды.', 'The VXLAN tunnel between two nodes is broken in four places, and pods on different nodes cannot see each other. Find and fix the breaks without recreating the pods.'),
  title: bi('Лабораторная: поды двух узлов не видят друг друга', 'Lab: pods on two nodes cannot see each other'),
  minutes: 45,
  theory: { slug: 'node-routes', title: NODES_TITLE },
  intro: bi(
    'На машине те же два узла, что в уроке о маршрутах и VXLAN, и туннель между ними уже построен. После неудачного обновления под `pod-a` на узле `node1` не может достучаться до пода `pod-c` на узле `node2`, а когда соединение удаётся наладить, большие ответы зависают. Поломок четыре. Найдите и исправьте их, не пересоздавая поды, и запишите в файл `/root/podnet.txt` по строке на каждую: что было не так и какой командой вы это увидели.',
    'The machine holds the same two nodes as the lesson on routes and VXLAN, with the tunnel between them already built. After a failed upgrade, pod `pod-a` on node `node1` cannot reach pod `pod-c` on node `node2`, and once the connection is made to work, large replies hang. There are four breaks. Find and fix them without recreating the pods, and write one line per break into the file `/root/podnet.txt`: what was wrong and which command showed it to you.',
  ),
  sources: src([N.flannelBackends, N.vxlanRfc, N.ipLink], [N.networkingRu, N.vxlanRfc, N.ipLink]),
  sections: [lab('lab', PODNET_LAB)],
});
