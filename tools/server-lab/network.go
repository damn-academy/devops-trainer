package main

// Lab networks in Kubernetes without anything from the cluster but
// NET_ADMIN in the machines' pods (design/13-lab-contract.md). The pod's own
// interface becomes pod0 and carries VXLAN between the space's pods; the
// lab card is eth0 with the spec's address and MAC. Every VLAN of a network
// is a VNI of its own, so a switch port is built where the machine is:
//
//	access VLAN v   eth0 is the VXLAN of v: untagged frames, like an access port
//	trunk           eth0 is a VLAN-filtering bridge over the VXLANs of its VLANs:
//	                the native one untagged, the others tagged, like a trunk
//
// Each VXLAN floods to the pods whose ports carry that VLAN (head-end
// replication), which is what a switch does with unknown and broadcast
// frames; the VXLAN learns where each MAC is, as a switch's table does.

import (
	"fmt"
	"sort"
	"strings"
)

// vni is the VXLAN of a network's VLAN.
func vni(netIndex, vlan int) int { return (netIndex+1)*4096 + vlan }

// cardName is the name of a machine's n-th lab card: eth0, eth1…
func cardName(i int) string { return fmt.Sprintf("eth%d", i) }

// networkScript is the root shell a machine's pod runs once every pod of the
// space has its address. ips maps machine names to pod addresses.
func networkScript(sp *LabSpec, m SpecMachine, ips map[string]string) string {
	netIndex := map[string]int{}
	for i, n := range sp.Networks {
		netIndex[n.Name] = i
	}
	var b strings.Builder
	b.WriteString("set -e\n")
	// The lab cards are eth0, eth1… When the uplink holds that name (a
	// pod, an Alpine VM) it keeps carrying the pod network as pod0; a link
	// that goes down loses its routes, so they are put back. An uplink with
	// another name (enp1s0 of an Ubuntu VM, which its network manager
	// watches) stays as it is. ul is the uplink the VXLANs ride on.
	b.WriteString(`up=$(ip -4 route show default | awk '{print $5; exit}')
if [ -e /sys/class/net/pod0 ]; then ul=pod0
elif [ "$up" = eth0 ]; then
  # The link's own subnet first: the default route needs its gateway reachable.
  routes=$( (ip -4 route show | grep -v '^default'; ip -4 route show | grep '^default') | grep ' dev eth0' || true)
  # A VM's DHCP client would take the address and resolv.conf away with the
  # link: it stops without a word, and the address, routes and DNS go back by hand.
  addrs=$(ip -o -4 addr show dev eth0 | awk '{print $4}'); cp /etc/resolv.conf /run/dt-resolv.conf 2>/dev/null || true
  pkill -9 -x dhcpcd 2>/dev/null || true; pkill -9 -x udhcpc 2>/dev/null || true
  ip link set eth0 down && ip link set eth0 name pod0 && ip link set pod0 up
  for a in $addrs; do ip addr add $a dev pod0 2>/dev/null || true; done
  grep -q nameserver /etc/resolv.conf 2>/dev/null || cp /run/dt-resolv.conf /etc/resolv.conf 2>/dev/null || true
  echo "$routes" | sed 's/ dev eth0/ dev pod0/' | while read -r r; do [ -n "$r" ] && ip route replace $r || true; done
  ul=pod0
else ul=$up
fi
mtu=$(( $(cat /sys/class/net/$ul/mtu) - 50 ))
`)
	for i, nic := range m.NICs {
		card := cardName(i)
		vl := nic.vlans()
		ni := netIndex[nic.Network]
		peers := func(vlan int) []string {
			var out []string
			for _, o := range sp.Machines {
				if o.Name == m.Name {
					continue
				}
				for _, on := range o.NICs {
					if on.Network != nic.Network {
						continue
					}
					for _, ov := range on.vlans() {
						if ov == vlan && ips[o.Name] != "" {
							out = append(out, ips[o.Name])
						}
					}
				}
			}
			sort.Strings(out)
			return out
		}
		vxlan := func(dev string, vlan int) {
			fmt.Fprintf(&b, "ip link add %s mtu $mtu type vxlan id %d dstport 4789 dev $ul\n", dev, vni(ni, vlan))
			for _, p := range peers(vlan) {
				fmt.Fprintf(&b, "bridge fdb append 00:00:00:00:00:00 dev %s dst %s\n", dev, p)
			}
		}
		if nic.Port != nil && nic.Port.Mode == "trunk" {
			fmt.Fprintf(&b, "ip link add %s mtu $mtu type bridge vlan_filtering 1\n", card)
			fmt.Fprintf(&b, "bridge vlan del dev %s vid 1 self\n", card)
			for j, v := range vl {
				dev := fmt.Sprintf("vx%d-%d", i, v)
				vxlan(dev, v)
				fmt.Fprintf(&b, "ip link set %s master %s\nbridge vlan del dev %s vid 1\nbridge vlan add dev %s vid %d pvid untagged\nip link set %s up\n", dev, card, dev, dev, v, dev)
				if j == 0 {
					fmt.Fprintf(&b, "bridge vlan add dev %s vid %d pvid untagged self\n", card, v)
				} else {
					fmt.Fprintf(&b, "bridge vlan add dev %s vid %d self\n", card, v)
				}
			}
		} else {
			vxlan(card, vl[0])
		}
		if nic.MAC != "" {
			fmt.Fprintf(&b, "ip link set %s address %s\n", card, nic.MAC)
		}
		if nic.Address != "" {
			fmt.Fprintf(&b, "ip addr add %s dev %s\n", nic.Address, card)
		}
		fmt.Fprintf(&b, "ip link set %s up\n", card)
		if nic.Gateway != "" {
			// The lab's gateway replaces the pod network's way out, as on the lab's own switch.
			fmt.Fprintf(&b, "ip route replace default via %s dev %s\n", nic.Gateway, card)
		}
	}
	// Names of the lab's machines at their lab addresses, as the browser's lab writes them.
	var hosts []string
	for _, o := range sp.Machines {
		for _, n := range o.NICs {
			if n.Address != "" {
				hosts = append(hosts, fmt.Sprintf("%s %s", strings.SplitN(n.Address, "/", 2)[0], o.Name))
				break
			}
		}
	}
	if len(hosts) > 0 {
		fmt.Fprintf(&b, "printf '%%s\\n' %s >> /etc/hosts\n", shellWords(hosts))
	}
	b.WriteString("mkdir -p /etc/dt && touch /etc/dt/network-done\n")
	return b.String()
}

func shellWords(ws []string) string {
	q := make([]string, len(ws))
	for i, w := range ws {
		q[i] = "'" + strings.ReplaceAll(w, "'", `'\''`) + "'"
	}
	return strings.Join(q, " ")
}
