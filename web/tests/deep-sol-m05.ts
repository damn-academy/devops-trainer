// Reference solutions of the real-machine labs of module 5 (m05-cni,
// m05-nodes, m05-svc, m05-podnet) and of its exam (exam.m05, both variants
// of the Service task in one run): the lines a learner types into the
// terminal of the first machine. Consumed by
// deep-reallab-v86.test.ts, which judges every goal after its lines.

import { cniCall, CONF_PATH } from '../src/blocks/deep/m05/cni';
import { BALANCE } from '../src/blocks/deep/m05/tasks-svc';
import { tunnel } from '../src/blocks/deep/m05/tasks-nodes';

type Sol = { goal: string; lines: string[]; waitMs?: number }[];

const VIP = '10.96.0.10';
const watch = (cmd: string) => `ip netns exec pod-a ping -c 3 10.244.2.2 >/dev/null & ${cmd}; wait`;

const CNI: Sol = [
  { goal: 'conf', lines: [`cat ${CONF_PATH}`] },
  { goal: 'sandbox', lines: ['ip netns add pod-a'] },
  { goal: 'add', lines: [cniCall('ADD', 'pod-a')] },
  { goal: 'ipam', lines: ['ls /var/lib/cni/networks/lab; cat /var/lib/cni/networks/lab/*; echo'] },
  { goal: 'second', lines: [`ip netns add pod-b && ${cniCall('ADD', 'pod-b')}`] },
  { goal: 'del', lines: [cniCall('DEL', 'pod-b')] },
];

const NODES: Sol = [
  { goal: 'look', lines: ['ip -n node1 route'] },
  { goal: 'lost', lines: ['ip netns exec pod-a ping -c 2 10.244.2.2'] },
  { goal: 'routes', lines: ['ip -n node1 route add 10.244.2.0/24 via 192.168.56.12 && ip -n node2 route add 10.244.1.0/24 via 192.168.56.11'] },
  { goal: 'wire', lines: [watch('ip netns exec node1 timeout 8 tcpdump -ni eth0 -c 2 icmp')], waitMs: 1000 },
  { goal: 'vxlan', lines: ['ip -n node1 route del 10.244.2.0/24 && ip -n node2 route del 10.244.1.0/24', tunnel(1), tunnel(2), 'ip netns exec pod-a ping -c 2 10.244.2.2'] },
  { goal: 'capsule', lines: [watch('ip netns exec node1 timeout 8 tcpdump -ni eth0 -c 4 udp port 4789')], waitMs: 1000 },
  { goal: 'mtu', lines: ['ip netns exec pod-a ping -c 1 -M do -s 1472 10.244.2.2', 'ip -n pod-a link set eth0 mtu 1450', 'ip netns exec pod-a ping -c 1 -M do -s 1422 10.244.2.2'] },
];

const SVC: Sol = [
  { goal: 'direct', lines: ['ip netns exec client curl -s http://10.244.1.2:8080', 'ip netns exec client curl -s http://10.244.1.3:8080'] },
  {
    goal: 'one',
    lines: [`iptables -t nat -N LAB-SERVICES && iptables -t nat -A PREROUTING -j LAB-SERVICES && iptables -t nat -A OUTPUT -j LAB-SERVICES && iptables -t nat -A LAB-SERVICES -d ${VIP}/32 -p tcp --dport 80 -j DNAT --to-destination 10.244.1.2:8080`, `curl -s http://${VIP}`],
  },
  {
    goal: 'balance',
    lines: [
      BALANCE.join(' && '),
      `iptables -t nat -D LAB-SERVICES -d ${VIP}/32 -p tcp --dport 80 -j DNAT --to-destination 10.244.1.2:8080 && iptables -t nat -A LAB-SERVICES -d ${VIP}/32 -p tcp --dport 80 -j LAB-SVC-WEB`,
      `for i in 1 2 3 4 5 6 7 8 9 10; do curl -s http://${VIP}; done`,
    ],
  },
  { goal: 'conntrack', lines: [`conntrack -L -d ${VIP}`] },
  { goal: 'from-pod', lines: [`ip netns exec client curl -s -m 4 http://${VIP}`, 'modprobe br_netfilter && sysctl -w net.bridge.bridge-nf-call-iptables=1', `ip netns exec client curl -s -m 4 http://${VIP}`] },
  { goal: 'nodeport', lines: ['iptables -t nat -A LAB-SERVICES -p tcp --dport 30080 -m addrtype --dst-type LOCAL -j LAB-SVC-WEB', 'ip netns exec client curl -s http://10.0.0.11:30080'] },
];

const PODNET: Sol = [
  {
    goal: 'ac',
    lines: [
      'ip -n node2 -d link show vxlan0',
      // node2's tunnel has the wrong network number: rebuild it with 42
      'ip -n node2 link del vxlan0',
      tunnel(2),
      'ip netns exec node1 sysctl -w net.ipv4.ip_forward=1',
      'ip -n pod-c route add default via 10.244.2.1',
      'ip netns exec pod-a ping -c 2 10.244.2.2',
    ],
  },
  {
    goal: 'big',
    lines: ['ip netns exec pod-a ping -c 1 -M do -s 1472 10.244.2.2', 'ip -n pod-a link set eth0 mtu 1450 && ip -n pod-c link set eth0 mtu 1450', 'ip netns exec pod-a ping -c 1 -M do -s 1422 10.244.2.2'],
  },
  {
    goal: 'notes',
    lines: [
      "printf '%s\\n' 'node2 vxlan0 had id 43 instead of 42 (ip -d link show vxlan0)' 'node1 ip_forward was 0 (sysctl net.ipv4.ip_forward)' 'pod-c had no default route (ip -n pod-c route)' 'pod MTU 1500 over a 1450 tunnel (ping -M do -s 1472)' > /root/podnet.txt",
    ],
  },
];

const EVIP = '10.96.0.20';
const n1 = (cmd: string) => `ip netns exec node1 ${cmd}`;
const EXAM: Sol = [
  {
    goal: 'tunnel',
    lines: [
      'ip -n node1 route; ip -n node2 -d link show vxlan0',
      // node2's tunnel listens on UDP 4790: rebuild it on 4789; node1 lost its route to node2's pods
      'ip -n node2 link del vxlan0',
      tunnel(2),
      'ip -n node1 route add 10.244.2.0/24 via 172.16.0.2 dev vxlan0',
      'ip netns exec pod-a ping -c 2 10.244.2.2',
    ],
  },
  { goal: 'svc-port', lines: [n1(`iptables -t nat -A PREROUTING -d ${EVIP}/32 -p tcp --dport 80 -j DNAT --to-destination 10.244.2.2:8080`), `ip netns exec pod-a curl -s -m 3 http://${EVIP}/`] },
  {
    goal: 'svc-both',
    lines: [
      n1(`iptables -t nat -F PREROUTING`),
      n1(`iptables -t nat -N SVC-WEB`),
      n1(`iptables -t nat -A SVC-WEB -p tcp -m statistic --mode random --probability 0.5 -j DNAT --to-destination 10.244.1.3:8080`),
      n1(`iptables -t nat -A SVC-WEB -p tcp -j DNAT --to-destination 10.244.2.2:8080`),
      n1(`iptables -t nat -A PREROUTING -d ${EVIP}/32 -p tcp --dport 80 -j SVC-WEB`),
      // pod-b sits on the same bridge as pod-a: its replies are bridged, so conntrack must see bridged traffic
      'modprobe br_netfilter',
      n1('sysctl -w net.bridge.bridge-nf-call-iptables=1'),
      `for i in 1 2 3 4 5 6; do ip netns exec pod-a curl -s -m 3 http://${EVIP}/; done`,
    ],
  },
  { goal: 'mtu', lines: ['for p in pod-a pod-b pod-c; do ip -n $p link set eth0 mtu 1450; done'] },
  { goal: 'vping', lines: ['ip -n node1 link add svc0 type dummy && ip -n node1 addr add 10.96.0.20/32 dev svc0 && ip -n node1 link set svc0 up', `ip netns exec pod-a ping -c 1 ${EVIP}`] },
];

export const SOL_M05: Record<string, Sol> = {
  'm05-cni': CNI,
  'm05-nodes': NODES,
  'm05-svc': SVC,
  'm05-podnet': PODNET,
  'exam.m05': EXAM,
};
