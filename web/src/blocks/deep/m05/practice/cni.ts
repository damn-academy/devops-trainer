// Module 5: the hand-made parts of the cluster network on the lab-deep
// machine. `lab-bridge` is a CNI plugin written in sh that does what the
// reference plugin `bridge` with the IPAM `host-local` does, and follows the
// CNI contract: CNI_COMMAND, CNI_CONTAINERID, CNI_NETNS and CNI_IFNAME in the
// environment, the network configuration on stdin, the result as JSON on
// stdout, the allocated addresses as files named after them in
// /var/lib/cni/networks/<network>. The machine setups write it and its
// configuration (one per "node"), start pods with it and, for the second
// lesson, build two nodes as two network namespaces on one switch.

/** The plugin. Kept POSIX sh for BusyBox ash; every command it runs is one the lesson teaches. */
// `%{` stands for the shell's `${` (a template literal would read it).
export const PLUGIN = String.raw`#!/bin/sh
# lab-bridge: a CNI plugin in sh. Like the reference plugin "bridge" with the
# IPAM "host-local": a bridge on the node, a veth pair into the pod's network
# namespace, the next free address of the node's range, a default route
# through the bridge. The runtime passes CNI_COMMAND, CNI_CONTAINERID,
# CNI_NETNS and CNI_IFNAME in the environment and the network configuration
# on stdin; the plugin prints the result as JSON.
conf=$(cat | tr -d '\n')
str() { printf '%s' "$conf" | sed -n "s/.*\"$1\" *: *\"\([^\"]*\)\".*/\1/p"; }
num() { printf '%s' "$conf" | sed -n "s/.*\"$1\" *: *\([0-9][0-9]*\).*/\1/p"; }
name=$(str name); br=$(str bridge); subnet=$(str subnet); gw=$(str gateway); mtu=$(num mtu)
bits=%{subnet#*/}
store=/var/lib/cni/networks/$name
host=veth$(printf '%s' "$CNI_CONTAINERID" | md5sum | cut -c1-8)
echo "$(date +%T) $CNI_COMMAND id=$CNI_CONTAINERID netns=$CNI_NETNS ifname=$CNI_IFNAME" >> /var/log/cni.log
fail() { printf '{"cniVersion":"1.0.0","code":%s,"msg":"%s"}\n' "$1" "$2"; exit 1; }
case "$CNI_COMMAND" in
VERSION)
  echo '{"cniVersion":"1.0.0","supportedVersions":["0.4.0","1.0.0"]}' ;;
ADD)
  [ -e "$CNI_NETNS" ] || fail 11 "netns $CNI_NETNS does not exist"
  mkdir -p "$store"
  if ! ip link show "$br" >/dev/null 2>&1; then
    ip link add "$br" type bridge && ip addr add "$gw/$bits" dev "$br" && ip link set "$br" up
  fi
  base=%{subnet%.*}; ip=
  for n in $(seq 2 254); do
    if [ ! -e "$store/$base.$n" ]; then ip=$base.$n; break; fi
  done
  [ -n "$ip" ] || fail 11 "no free address in $subnet"
  echo "$CNI_CONTAINERID" > "$store/$ip"
  ip link add "$host" type veth peer name "new$$" || fail 11 "cannot create a veth pair"
  ip link set "new$$" netns "$CNI_NETNS"
  ip link set "$host" master "$br"
  in="nsenter --net=$CNI_NETNS"
  $in ip link set "new$$" name "$CNI_IFNAME"
  if [ -n "$mtu" ]; then $in ip link set "$CNI_IFNAME" mtu "$mtu"; ip link set "$host" mtu "$mtu"; fi
  ip link set "$host" up
  $in ip addr add "$ip/$bits" dev "$CNI_IFNAME"
  $in ip link set "$CNI_IFNAME" up
  $in ip link set lo up
  $in ip route add default via "$gw"
  mac=$($in ip -o link show "$CNI_IFNAME" | sed -n 's/.*link\/ether \([0-9a-f:]*\).*/\1/p')
  cat <<EOF
{
  "cniVersion": "1.0.0",
  "interfaces": [
    {"name": "$host"},
    {"name": "$CNI_IFNAME", "mac": "$mac", "sandbox": "$CNI_NETNS"}
  ],
  "ips": [{"address": "$ip/$bits", "gateway": "$gw", "interface": 1}],
  "routes": [{"dst": "0.0.0.0/0", "gw": "$gw"}]
}
EOF
  ;;
DEL)
  for f in "$store"/*; do
    [ -f "$f" ] && [ "$(cat "$f")" = "$CNI_CONTAINERID" ] && rm -f "$f"
  done
  ip link del "$host" 2>/dev/null
  true ;;
CHECK) true ;;
*) fail 4 "unknown CNI_COMMAND $CNI_COMMAND" ;;
esac
`.replace(/%\{/g, '${');

/** The network configuration of a node: the kubelet's node gets 10.244.1.0/24. */
export const conf = (name: string, subnet: string, mtu?: number): string => {
  const base = subnet.replace(/\.0\/\d+$/, '');
  return [
    '{',
    '  "cniVersion": "1.0.0",',
    `  "name": "${name}",`,
    '  "type": "lab-bridge",',
    '  "bridge": "cni0",',
    `  "subnet": "${subnet}",`,
    `  "gateway": "${base}.1"${mtu ? ',' : ''}`,
    ...(mtu ? [`  "mtu": ${mtu}`] : []),
    '}',
    '',
  ].join('\n');
};

const b64 = (s: string) => (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64'));
/** Write a file from the setup in one command. */
export const writeFile = (path: string, text: string, mode = '644'): string => `mkdir -p ${path.replace(/\/[^/]+$/, '')} && echo ${b64(text)} | base64 -d > ${path} && chmod ${mode} ${path}`;

export const PLUGIN_PATH = '/opt/cni/bin/lab-bridge';
export const CONF_PATH = '/etc/cni/net.d/10-lab.conf';

/** The plugin and the node's configuration, as the node's packages would leave them. */
export const CNI_SETUP: string[] = [writeFile(PLUGIN_PATH, PLUGIN, '755'), writeFile(CONF_PATH, conf('lab', '10.244.1.0/24')), 'sysctl -qw net.ipv4.ip_forward=1'];

/** The command the runtime runs for a pod: ADD or DEL of the plugin with the configuration on stdin. */
export const cniCall = (cmd: 'ADD' | 'DEL', pod: string, confPath = CONF_PATH): string =>
  `CNI_COMMAND=${cmd} CNI_CONTAINERID=${pod} CNI_NETNS=/run/netns/${pod} CNI_IFNAME=eth0 CNI_PATH=/opt/cni/bin ${PLUGIN_PATH} < ${confPath}`;

/** A pod as the runtime starts it: a network namespace, then ADD. */
export const podUp = (pod: string, confPath = CONF_PATH, inNode = ''): string =>
  `ip netns add ${pod} && ${inNode ? `ip netns exec ${inNode} sh -c '${cniCall('ADD', pod, confPath)}'` : cniCall('ADD', pod, confPath)} >/dev/null`;

/** A web server in a pod: BusyBox httpd on port 8080 answering `hello from <pod>`. */
export const webIn = (pod: string): string =>
  `mkdir -p /srv/${pod} && echo "hello from ${pod}" > /srv/${pod}/index.html && ip netns exec ${pod} httpd -p 8080 -h /srv/${pod}`;

// ── two nodes on one machine ─────────────────────────────────────────────

export const NODE1 = '192.168.56.11';
export const NODE2 = '192.168.56.12';

/** A node as a network namespace on the switch `lan`: its own interfaces, routes and rules, forwarding on. */
const nodeUp = (n: 1 | 2): string =>
  [
    `ip netns add node${n}`,
    `ip link add n${n} type veth peer name eth0 netns node${n}`,
    `ip link set n${n} master lan up`,
    `ip -n node${n} addr add ${n === 1 ? NODE1 : NODE2}/24 dev eth0`,
    `ip -n node${n} link set eth0 up`,
    `ip -n node${n} link set lo up`,
    `ip netns exec node${n} sysctl -qw net.ipv4.ip_forward=1`,
  ].join(' && ');

export const nodeConf = (n: 1 | 2) => `/etc/cni/node${n}/10-lab.conf`;

/**
 * The two-node cluster of lesson 2: the switch `lan` in the host's namespace,
 * node1 (192.168.56.11, pods 10.244.1.0/24) and node2 (192.168.56.12, pods
 * 10.244.2.0/24), pod-a on node1 and pod-c on node2, each started by the
 * plugin inside its node's namespace. No routes between the nodes' pod ranges.
 */
export const NODES_SETUP: string[] = [
  writeFile(PLUGIN_PATH, PLUGIN, '755'),
  writeFile(nodeConf(1), conf('node1', '10.244.1.0/24')),
  writeFile(nodeConf(2), conf('node2', '10.244.2.0/24')),
  'ip link add lan type bridge && ip link set lan up',
  nodeUp(1),
  nodeUp(2),
  podUp('pod-a', nodeConf(1), 'node1'),
  podUp('pod-b', nodeConf(1), 'node1'),
  podUp('pod-c', nodeConf(2), 'node2'),
  // IPv6 router solicitations would mix into the learner's tcpdump of the wire.
  'for n in node1 node2 pod-a pod-b pod-c; do ip netns exec $n sysctl -qw net.ipv6.conf.all.disable_ipv6=1; done',
  // The checks ping the pods too; with the default ICMP rate limit the node
  // would then swallow the "Destination Net Unreachable" the learner must see.
  'for n in node1 node2; do ip netns exec $n sysctl -qw net.ipv4.icmp_ratelimit=0; done',
];

/** The pods of lesson 3: web-1, web-2 with a web server each, and client, all on this node. */
export const SVC_SETUP: string[] = [
  ...CNI_SETUP,
  // A node of a cluster has a default route; without one the kernel refuses a
  // connection to 10.96.0.10 before the nat OUTPUT chain could redirect it.
  'ip route replace default via 10.0.0.1 dev eth0',
  podUp('web-1'),
  podUp('web-2'),
  podUp('client'),
  webIn('web-1'),
  webIn('web-2'),
];
