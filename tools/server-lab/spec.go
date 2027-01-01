package main

// The lab spec (design/13-lab-contract.md), as the page sends it: machines
// with an OS class and what they need, networks with fixed addresses and
// switch ports, and a cluster. The controller decides from it how to run
// each machine; it knows no lesson.

import (
	"fmt"
	"net/netip"
	"regexp"
)

// LabSpec mirrors web/src/core/lab-spec.ts.
type LabSpec struct {
	ID       string        `json:"id"`
	Machines []SpecMachine `json:"machines"`
	Networks []SpecNetwork `json:"networks,omitempty"`
	Cluster  *SpecCluster  `json:"cluster,omitempty"`
}

// SpecMachine is one machine of a spec.
type SpecMachine struct {
	Name     string    `json:"name"`
	OS       string    `json:"os"`
	Needs    SpecNeeds `json:"needs,omitempty"`
	CPUs     int       `json:"cpus,omitempty"`
	MemoryMB int       `json:"memoryMB,omitempty"`
	NICs     []SpecNIC `json:"nics,omitempty"`
	// Arch is the processor architecture; empty means x86. A riscv64
	// machine runs in the browser's rv64 engine, not in this lab.
	Arch string `json:"arch,omitempty"`
}

// SpecDisk is one extra disk of a machine.
type SpecDisk struct {
	SizeMB int `json:"sizeMB"`
}

// SpecNeeds is what a container cannot give.
type SpecNeeds struct {
	Kernel bool       `json:"kernel,omitempty"`
	Disks  []SpecDisk `json:"disks,omitempty"`
	Nested bool       `json:"nested,omitempty"`
	// Kubelet: the Kubernetes node kit (kit.go); ControlPlane: etcd and
	// kube-apiserver start at boot, as in the browser's lab-kube-api.
	Kubelet      bool `json:"kubelet,omitempty"`
	ControlPlane bool `json:"controlPlane,omitempty"`
}

// SpecNIC is a machine's card on a lab network.
type SpecNIC struct {
	Network string    `json:"network"`
	Address string    `json:"address,omitempty"`
	DHCP    bool      `json:"dhcp,omitempty"`
	MAC     string    `json:"mac,omitempty"`
	Gateway string    `json:"gateway,omitempty"`
	Port    *SpecPort `json:"port,omitempty"`
}

// SpecPort is a switch port: an access VLAN or a trunk.
type SpecPort struct {
	Mode  string `json:"mode"`
	VLAN  int    `json:"vlan"`
	VLANs []int  `json:"vlans,omitempty"`
}

// SpecNetwork is a lab network.
type SpecNetwork struct {
	Name string `json:"name"`
	CIDR string `json:"cidr"`
}

// SpecCluster asks for a Kubernetes cluster.
type SpecCluster struct {
	Flavour string `json:"flavour"`
	Nodes   int    `json:"nodes"`
	Client  string `json:"client,omitempty"`
}

var macRE = regexp.MustCompile(`^([0-9a-f]{2}:){5}[0-9a-f]{2}$`)

// krMachine names the kuberoot nodes, which a spec's own machines may not use.
var krMachine = regexp.MustCompile(`^kr-[0-9]+$`)

// container reports whether a container serves the machine: Alpine with
// nothing a container cannot give.
func (m SpecMachine) container() bool {
	return m.OS == "alpine" && !m.Needs.Kernel && len(m.Needs.Disks) == 0 && !m.Needs.Nested && !m.Needs.Kubelet
}

// vlans are the VLANs a card's port carries; the first is untagged.
func (n SpecNIC) vlans() []int {
	p := n.Port
	if p == nil {
		return []int{1}
	}
	if p.Mode == "trunk" {
		return append([]int{p.VLAN}, p.VLANs...)
	}
	return []int{p.VLAN}
}

// check validates a spec's shape; what a backend can run is its own question.
func (sp *LabSpec) check(maxMachines int) error {
	if len(sp.Machines) > maxMachines {
		return fmt.Errorf("a space has at most %d machines", maxMachines)
	}
	if len(sp.Machines) == 0 && sp.Cluster == nil {
		return fmt.Errorf("the spec has no machines and no cluster")
	}
	nets := map[string]bool{}
	for _, n := range sp.Networks {
		if _, err := netip.ParsePrefix(n.CIDR); err != nil {
			return fmt.Errorf("network %s: %v", n.Name, err)
		}
		nets[n.Name] = true
	}
	seen := map[string]bool{}
	for _, m := range sp.Machines {
		if !machineName.MatchString(m.Name) || seen[m.Name] || krMachine.MatchString(m.Name) {
			return fmt.Errorf("bad or repeated machine name %q", m.Name)
		}
		seen[m.Name] = true
		switch m.OS {
		case "alpine", "ubuntu", "installer":
		default:
			return fmt.Errorf("%s: unknown OS class %q", m.Name, m.OS)
		}
		if m.Arch != "" && m.Arch != "x86" {
			return fmt.Errorf("%s: the server lab runs x86 machines, not %s", m.Name, m.Arch)
		}
		if m.Needs.Kubelet && m.OS != "alpine" {
			return fmt.Errorf("%s: the Kubernetes node kit runs on Alpine", m.Name)
		}
		if len(m.NICs) > 4 {
			return fmt.Errorf("%s: at most 4 network cards", m.Name)
		}
		for _, n := range m.NICs {
			if !nets[n.Network] {
				return fmt.Errorf("%s: no network %q", m.Name, n.Network)
			}
			if n.Address != "" {
				if _, err := netip.ParsePrefix(n.Address); err != nil {
					return fmt.Errorf("%s: address %q: %v", m.Name, n.Address, err)
				}
			}
			if n.Gateway != "" {
				if _, err := netip.ParseAddr(n.Gateway); err != nil {
					return fmt.Errorf("%s: gateway %q: %v", m.Name, n.Gateway, err)
				}
			}
			if n.MAC != "" && !macRE.MatchString(n.MAC) {
				return fmt.Errorf("%s: MAC %q", m.Name, n.MAC)
			}
			for _, v := range n.vlans() {
				if v < 1 || v > 4094 {
					return fmt.Errorf("%s: VLAN %d", m.Name, v)
				}
			}
		}
	}
	if c := sp.Cluster; c != nil {
		switch c.Flavour {
		case "kuberoot", "kubeadm":
		default:
			return fmt.Errorf("unknown cluster flavour %q", c.Flavour)
		}
	}
	return nil
}
