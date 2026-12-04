// The exam of module 5 «Сеть кластера, сервисы и Gateway API» (design/10
// §4.1 and §6.1): tasks on a real lab-deep machine in this tab (Exam.inTab
// with the widget linux.lab). The scene is the two nodes of the lesson on
// routes and VXLAN, as a colleague left them after a failed upgrade: the
// tunnel on node2 listens on another UDP port, node1 has lost its route to
// node2's pods, the pods' MTU ignores the tunnel, and pods pod-b and pod-c
// run web servers on port 8080. The learner repairs the pod network and
// builds a Service from DNAT rules on node1. The Service task has two
// variants (pool), so a retake after 24 hours gets another one.
//
// The reference solution runs on the real emulator in CI
// (tests/deep-reallab-v86.test.ts, lab id `exam.m05`, both variants).

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { HOST, deepLab, hostMachine, out, tag, type DeepGoal } from '../lab';
import { NODES_SETUP, webIn } from './cni';
import { tunnel } from './tasks-nodes';

const PODS = ['pod-a', 'pod-b', 'pod-c'];
const VIP = '10.96.0.20';

/** Started once before the learner gets the prompt. */
const SCENE: string[] = [
  ...NODES_SETUP,
  tunnel(1),
  tunnel(2).replace('dstport 4789', 'dstport 4790'),
  'ip -n node1 route del 10.244.2.0/24',
  webIn('pod-b'),
  webIn('pod-c'),
  `mkdir -p /var/lib/lab-break && for p in ${PODS.join(' ')}; do echo "$p=$(stat -L -c %i /run/netns/$p)"; done > /var/lib/lab-break/exam`,
];

const STATE = [
  `while IFS== read p i; do [ "$(stat -L -c %i /run/netns/$p 2>/dev/null)" = "$i" ] && echo "@same $p"; done < /var/lib/lab-break/exam`,
  `echo "@ac $(ip netns exec pod-a ping -c1 -W2 10.244.2.2 >/dev/null 2>&1 && echo 1)"`,
  `echo "@r1 $(ip -n node1 route show 10.244.2.0/24)"`,
  `echo "@r2 $(ip -n node2 route show 10.244.1.0/24)"`,
  `for p in ${PODS.join(' ')}; do echo "@mtu-$p $(ip -n $p -o link show eth0 2>/dev/null | sed -n 's/.* mtu \\([0-9]*\\) .*/\\1/p')"; done`,
  // One request first: when the Service does not answer, the probe does not wait for eleven more.
  `r=$(ip netns exec pod-a curl -s -m 2 http://${VIP}/ 2>/dev/null); echo "$r" > /tmp/.dt-svc`,
  `if [ -n "$r" ]; then for i in 1 2 3 4 5 6 7 8 9 10 11; do ip netns exec pod-a curl -s -m 2 http://${VIP}/ 2>/dev/null; done >> /tmp/.dt-svc; fi`,
  `echo "@svc-b $(grep -c 'hello from pod-b' /tmp/.dt-svc)"`,
  `echo "@svc-c $(grep -c 'hello from pod-c' /tmp/.dt-svc)"`,
  `echo "@vping $(ip netns exec pod-a ping -c1 -W1 ${VIP} >/dev/null 2>&1 && echo 1)"`,
].join('\n');

const PROBES: LabProbe[] = [{ id: 'net', on: HOST, cmd: STATE }];

const s = (f: Facts, t: string) => tag(f, 'net', t);
const n = (f: Facts, t: string) => Number(s(f, t)) || 0;
const kept = (f: Facts) => PODS.every((p) => new RegExp(`^@same ${p}$`, 'm').test(out(f, 'net')));
const tunnelled = (f: Facts) => /via \S+ dev vxlan0/.test(s(f, 'r1')) && /via \S+ dev vxlan0/.test(s(f, 'r2'));
const RECREATED = {
  if: (f: Facts) => !kept(f),
  say: bi('Пространство имён пода создано заново, а по условию поды нужно сохранить. Чтобы начать заново, перезапустите машину кнопкой «Сбросить».', 'A pod’s namespace was created anew, while the task says the pods must be kept. To start over, reset the machine with the “Reset” button.'),
};
const NO_TUNNEL = { if: (f: Facts) => !s(f, 'ac'), say: bi('Под `pod-a` пока не достаёт до `pod-c` на втором узле, а сервис ведёт к подам через этот же путь.', 'Pod `pod-a` cannot reach `pod-c` on the second node yet, and the Service leads to the pods along this same path.') };

export const EXAM_GOALS: DeepGoal[] = [
  {
    id: 'tunnel',
    prompt: bi(
      'Под `pod-a` на узле `node1` не получает ответа от пода `pod-c` (`10.244.2.2`) на узле `node2`. Почините сеть подов так, чтобы пакеты между узлами шли через туннель VXLAN, и не пересоздавайте поды.',
      'Pod `pod-a` on node `node1` gets no answer from pod `pod-c` (`10.244.2.2`) on node `node2`. Repair the pod network so that the packets between the nodes go through the VXLAN tunnel, and do not recreate the pods.',
    ),
    concepts: ['deep.vxlan', 'deep.node-routes'],
    reads: ['net'],
    check: {
      when: (f) => !!s(f, 'ac') && tunnelled(f) && kept(f),
      fail: [RECREATED, { if: (f) => !!s(f, 'ac') && !tunnelled(f), say: bi('Ping проходит, но не через туннель: маршруты к подсетям подов должны вести через `vxlan0`.', 'The ping passes, but not through the tunnel: the routes to the pod subnets must lead through `vxlan0`.') }],
    },
  },
  {
    id: 'svc-port',
    prompt: bi(
      `Сделайте на узле \`node1\` сервис с адресом \`${VIP}\` и портом 80, который ведёт на веб-сервер пода \`pod-c\`, слушающий порт 8080. Запрос \`curl http://${VIP}/\` из пода \`pod-a\` должен возвращать \`hello from pod-c\`.`,
      `On node \`node1\`, make a Service with the address \`${VIP}\` and port 80 that leads to the web server of pod \`pod-c\`, which listens on port 8080. The request \`curl http://${VIP}/\` from pod \`pod-a\` must return \`hello from pod-c\`.`,
    ),
    concepts: ['deep.service-dnat', 'deep.dnat'],
    reads: ['net'],
    check: { when: (f) => n(f, 'svc-c') > 0 && kept(f), fail: [RECREATED, NO_TUNNEL] },
  },
  {
    id: 'svc-both',
    prompt: bi(
      `Сделайте на узле \`node1\` сервис с адресом \`${VIP}\` и портом 80, который делит запросы между веб-серверами подов \`pod-b\` и \`pod-c\`, оба слушают порт 8080. Запросы \`curl http://${VIP}/\` из пода \`pod-a\` должны получать ответы от обоих подов.`,
      `On node \`node1\`, make a Service with the address \`${VIP}\` and port 80 that splits the requests between the web servers of pods \`pod-b\` and \`pod-c\`, both listening on port 8080. Requests \`curl http://${VIP}/\` from pod \`pod-a\` must get answers from both pods.`,
    ),
    concepts: ['deep.service-dnat', 'deep.dnat', 'deep.br-netfilter'],
    reads: ['net'],
    check: {
      when: (f) => n(f, 'svc-b') > 0 && n(f, 'svc-c') > 0 && kept(f),
      fail: [
        RECREATED,
        NO_TUNNEL,
        { if: (f) => n(f, 'svc-c') > 0 && n(f, 'svc-b') === 0, say: bi('Отвечает только `pod-c`. Если правило для `pod-b` есть, вспомните, что происходит с ответом пода, который стоит на том же мосту, что и клиент.', 'Only `pod-c` answers. If there is a rule for `pod-b`, remember what happens to the reply of a pod on the same bridge as the client.') },
      ],
    },
  },
  {
    id: 'mtu',
    prompt: bi(
      'Большие пакеты подов теряются в туннеле. Дайте интерфейсам всех трёх подов MTU, который учитывает обёртку VXLAN, не пересоздавая поды.',
      'Large pod packets get lost in the tunnel. Give the interfaces of all three pods an MTU that allows for the VXLAN wrapping, without recreating the pods.',
    ),
    concepts: ['deep.mtu'],
    reads: ['net'],
    check: {
      when: (f) => PODS.every((p) => n(f, `mtu-${p}`) >= 1280 && n(f, `mtu-${p}`) <= 1450) && kept(f),
      fail: [RECREATED, { if: (f) => PODS.some((p) => n(f, `mtu-${p}`) > 1450), say: bi('У одного из подов MTU всё ещё больше, чем помещается в туннель.', 'One of the pods still has an MTU larger than fits into the tunnel.') }],
    },
  },
  {
    id: 'vping',
    prompt: bi(
      `Команда мониторинга проверяет сервисы командой ping, и ей нужно, чтобы адрес \`${VIP}\` отвечал на ping из пода \`pod-a\`, а запросы по HTTP к нему по-прежнему доходили до подов. В курсе этого не было: найдите способ в справке \`ip\` или \`iptables\`.`,
      `The monitoring team checks Services with ping, and needs the address \`${VIP}\` to answer a ping from pod \`pod-a\`, while HTTP requests to it still reach the pods. The course did not show this: find a way in the help of \`ip\` or \`iptables\`.`,
    ),
    concepts: ['deep.clusterip'],
    reads: ['net'],
    check: {
      when: (f) => !!s(f, 'vping') && n(f, 'svc-b') + n(f, 'svc-c') > 0,
      fail: [{ if: (f) => !!s(f, 'vping') && n(f, 'svc-b') + n(f, 'svc-c') === 0, say: bi('Ping проходит, но HTTP-запросы к сервису больше не доходят до подов.', 'The ping passes, but HTTP requests to the Service no longer reach the pods.') }],
    },
  },
];

/** The machine of the exam, also booted by the CI test of the reference solution. */
export const EXAM_LAB = deepLab({
  id: 'exam.m05',
  machines: [hostMachine(bi('два узла кластера в одной машине', 'two cluster nodes in one machine'), SCENE)],
  probes: PROBES,
  tasks: EXAM_GOALS,
});

const goal = (id: string) => EXAM_GOALS.find((g) => g.id === id)!;
const real = (id: string, weight: number, prompt: Bi, extra: Partial<ExamTask> = {}): ExamTask =>
  ({ id, weight, kind: 'real', real: { prompt, concepts: goal(id).concepts ?? [], goals: [{ id, label: goal(id).prompt, on: HOST, check: goal(id).check }] }, ...extra }) as ExamTask;

const TASKS: ExamTask[] = [
  real('tunnel', 35, goal('tunnel').prompt, { critical: true }),
  real('svc-port', 35, goal('svc-port').prompt, { critical: true, pool: 'svc' }),
  real('svc-both', 35, goal('svc-both').prompt, { critical: true, pool: 'svc' }),
  real('mtu', 20, goal('mtu').prompt),
  real('vping', 10, goal('vping').prompt, { beyond: true }),
];

export const M05_EXAM: Exam = {
  id: 'deep.exam.m05',
  block: 'deep',
  title: bi('Экзамен модуля 5: сеть подов после неудачного обновления', 'Module 5 exam: the pod network after a failed upgrade'),
  intro: bi(
    'Четыре задачи на настоящей машине Linux в этой вкладке. Засчитывается состояние машины: маршруты, туннель, правила и MTU подов, а не набранные команды. Подсказок нет, справка машины открыта: `man` и `--help`. Экзамен засчитан, если набрано 70 баллов из 100 и решены обе обязательные задачи. Пересдача открывается через сутки, и в ней будет другой вариант.',
    'Four tasks on a real Linux machine in this tab. What counts is the state of the machine: the routes, the tunnel, the rules and the pods’ MTU, not the commands you typed. There are no hints, and the machine’s documentation is open: `man` and `--help`. The exam passes with 70 points of 100 and both required tasks solved. A retake opens after a day, and it has another variant.',
  ),
  story: bi(
    'На машине два узла кластера, `node1` и `node2`, с подами `pod-a`, `pod-b` на первом и `pod-c` на втором, как в уроке о маршрутах и VXLAN. Коллега обновлял сеть узлов и не закончил: поды разных узлов не видят друг друга, а сервиса, который он обещал команде, ещё нет. Поды пересоздавать нельзя, в них работают приложения.',
    'The machine holds two cluster nodes, `node1` and `node2`, with pods `pod-a` and `pod-b` on the first and `pod-c` on the second, as in the lesson on routes and VXLAN. A colleague was upgrading the nodes’ network and did not finish: pods on different nodes cannot see each other, and the Service he promised the team does not exist yet. The pods must not be recreated, since applications run in them.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['man', 'help'],
  tasks: TASKS,
  explain: [
    {
      id: 'e1',
      prompt: bi(
        'Руководитель спрашивает: «Почему маленькие запросы между подами проходили, а большие ответы зависали, пока вы не поменяли MTU?»',
        'The team lead asks: “Why did small requests between pods pass, while large replies hung until you changed the MTU?”',
      ),
      keyPoints: [
        bi('туннель VXLAN оборачивает пакет пода и добавляет 50 байт заголовков', 'the VXLAN tunnel wraps the pod’s packet and adds 50 bytes of headers'),
        bi('пакет в 1500 байт после обёртки не помещается в сеть узлов, а дробить его запрещено', 'a 1500-byte packet no longer fits the node network once wrapped, and fragmenting it is forbidden'),
        bi('маленькие пакеты помещаются, поэтому соединение устанавливается и зависает только на больших ответах', 'small packets fit, so the connection is set up and hangs only on large replies'),
      ],
    },
    {
      id: 'e2',
      prompt: bi(
        '«Где существует адрес сервиса, если его нет ни на одном интерфейсе, и кто в кластере пишет такие правила?»',
        '“Where does the Service address live if no interface has it, and who writes such rules in a cluster?”',
      ),
      keyPoints: [
        bi('адрес существует только в правилах DNAT, которые переписывают адрес назначения на адрес пода', 'the address exists only in DNAT rules that rewrite the destination to a pod’s address'),
        bi('conntrack запоминает замену и переписывает ответы обратно', 'conntrack remembers the rewrite and rewrites the replies back'),
        bi('в кластере правила на каждом узле пишет kube-proxy по Service и EndpointSlice', 'in a cluster kube-proxy writes the rules on every node from the Service and its EndpointSlices'),
      ],
    },
  ],
  inTab: { widget: 'linux.lab', props: { ...EXAM_LAB, mode: 'exam', examId: 'deep.exam.m05', rows: 22 } },
};
