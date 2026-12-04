package main

// Machines that need more than a container (design/13-lab-contract.md):
// Ubuntu, a machine with its own disks or kernel, kubeadm nodes. On the
// Kubernetes backend they are KubeVirt virtual machines in the space's
// namespace. Each boots a cloud image and, from its cloud-init, fetches
// server-lab-agent from the gateway and dials back with the space's own
// token; from then on commands, terminals and facts go through the agent,
// as on a company's registered servers. Extra disks are KubeVirt empty
// disks, so LVM lessons get real block devices that vanish with the space.

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"
)

const labelAgent = "server-lab.damn.academy/agent"

// spaceToken is a new token for a space's virtual machines to dial the gateway with.
func spaceToken() string {
	b := make([]byte, 24)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

// tokenLabel is the label value that finds a space by its agent token.
func tokenLabel(tok string) string {
	h := sha256.Sum256([]byte(tok))
	return hex.EncodeToString(h[:])[:40]
}

// vmAgentName is the registry name of a space machine's agent.
func vmAgentName(space, machine string) string { return space + "/" + machine }

// vmImage is the containerDisk a machine boots, by OS class.
func (s *Server) vmImage(os string) string {
	if os == "alpine" {
		return s.cfg.AlpineDisk
	}
	return s.cfg.UbuntuDisk
}

// vmUserData is the machine's first-boot script: the packages its class
// needs for lessons, then the agent, started now and at every boot.
func (s *Server) vmUserData(m SpecMachine, space, token string) string {
	var b strings.Builder
	b.WriteString("#!/bin/sh\nmkdir -p /usr/local/bin /usr/local/sbin\n")
	fmt.Fprintf(&b, "hostname %s; echo %s > /etc/hostname\n", m.Name, m.Name)
	switch m.OS {
	case "alpine":
		// The lesson packages of the browser's lab-node image.
		fmt.Fprintf(&b, "apk add --no-cache %s || apk add --no-cache %s\n", s.cfg.AlpinePackages, s.cfg.AlpinePackages)
		if m.Needs.Kubelet {
			// The Kubernetes node kit, as the browser's lab-kube image has it
			// (kit.go). A machine still on cgroup v1 boots again first: the
			// agent starts after that boot, so the space is ready only once the
			// node runs.
			api := ""
			if m.Needs.ControlPlane {
				api = " api"
			}
			fmt.Fprintf(&b, "cat > /usr/local/sbin/lab-kube-install <<'EOF_KIT'\n%sEOF_KIT\nchmod +x /usr/local/sbin/lab-kube-install\nkit=0; /usr/local/sbin/lab-kube-install%s || kit=$?\n", kubeKitScript(s.cfg.GatewayURL, s.kubePackages()), api)
		}
	default:
		b.WriteString("command -v curl >/dev/null || (apt-get update && apt-get install -y curl)\n")
		if len(m.NICs) > 0 && m.NICs[0].Address != "" {
			// Behind the VM's NAT every node has the same uplink address: a
			// kubelet installed later registers the lab card's address instead.
			fmt.Fprintf(&b, "echo 'KUBELET_EXTRA_ARGS=--node-ip=%s' > /etc/default/kubelet\n", strings.SplitN(m.NICs[0].Address, "/", 2)[0])
		}
	}
	gw := s.cfg.GatewayURL
	fmt.Fprintf(&b, `arch=$(uname -m); case $arch in x86_64) arch=amd64;; aarch64) arch=arm64;; esac
for i in $(seq 1 60); do (curl -fsSL -o /usr/local/bin/server-lab-agent %s/agent/download/$arch || wget -qO /usr/local/bin/server-lab-agent %s/agent/download/$arch) && break; sleep 5; done
chmod +x /usr/local/bin/server-lab-agent
mkdir -p /etc/server-lab-agent && printf '%%s' '%s' > /etc/server-lab-agent/token && chmod 600 /etc/server-lab-agent/token
cat > /usr/local/sbin/server-lab-agent-run <<'EOF'
#!/bin/sh
exec /usr/local/bin/server-lab-agent --gateway %s --token-file /etc/server-lab-agent/token --name %s --os %s >>/var/log/server-lab-agent.log 2>&1
EOF
chmod +x /usr/local/sbin/server-lab-agent-run
if command -v systemctl >/dev/null; then
  printf '[Unit]\nAfter=network-online.target\n[Service]\nExecStart=/usr/local/sbin/server-lab-agent-run\nRestart=always\n[Install]\nWantedBy=multi-user.target\n' > /etc/systemd/system/server-lab-agent.service
  systemctl daemon-reload; systemctl enable --now server-lab-agent
else
  printf '#!/sbin/openrc-run\ncommand=/usr/local/sbin/server-lab-agent-run\ncommand_background=true\npidfile=/run/server-lab-agent.pid\n' > /etc/init.d/server-lab-agent
  chmod +x /etc/init.d/server-lab-agent; rc-update add server-lab-agent default
  if [ "${kit:-0}" = %d ]; then reboot; else rc-service server-lab-agent start; fi
fi
`, gw, gw, token, gw, m.Name, m.OS, kitNeedsReboot)
	_ = space
	return b.String()
}

// kubePackages are the node kit's packages, as configured.
func (s *Server) kubePackages() string {
	if s.cfg.KubePackages != "" {
		return s.cfg.KubePackages
	}
	return kubeKitPackages
}

// vmObjects are a machine's first-boot Secret and its VMI.
func (s *Server) vmObjects(space string, m SpecMachine, token string) []object {
	objs := []object{
		{"/api/v1/namespaces/" + space + "/secrets", map[string]any{
			"apiVersion": "v1", "kind": "Secret",
			"metadata":   map[string]any{"name": m.Name + "-cloudinit"},
			"stringData": map[string]string{"userdata": s.vmUserData(m, space, token)},
		}},
	}
	if m.OS != "alpine" {
		// Ubuntu's image leaves a 2.5 GB root, too small for containerd and
		// a cluster's images: the root is a copy of the image on a disk of
		// its own size, which cloud-init grows the root partition into.
		objs = append(objs, object{"/apis/cdi.kubevirt.io/v1beta1/namespaces/" + space + "/datavolumes", map[string]any{
			"apiVersion": "cdi.kubevirt.io/v1beta1", "kind": "DataVolume",
			"metadata": map[string]any{"name": m.Name + "-root"},
			"spec": map[string]any{
				"source":  map[string]any{"registry": map[string]any{"url": "docker://" + s.cfg.UbuntuDisk}},
				"storage": map[string]any{"accessModes": []string{"ReadWriteOnce"}, "resources": map[string]any{"requests": map[string]string{"storage": fmt.Sprintf("%dGi", s.cfg.UbuntuRootGB)}}},
			},
		}})
	}
	return append(objs, object{"/apis/kubevirt.io/v1/namespaces/" + space + "/virtualmachineinstances", s.vmi(space, m)})
}

// vmi is a machine as a KubeVirt VirtualMachineInstance.
func (s *Server) vmi(space string, m SpecMachine) map[string]any {
	cpus := m.CPUs
	if cpus == 0 {
		cpus = 1
	}
	mem := m.MemoryMB
	if mem == 0 {
		mem = s.cfg.VMMemoryMB
	}
	disks := []any{
		map[string]any{"name": "root", "disk": map[string]any{"bus": "virtio"}, "bootOrder": 1},
		map[string]any{"name": "cloudinit", "disk": map[string]any{"bus": "virtio"}},
	}
	volumes := []any{
		map[string]any{"name": "root", "containerDisk": map[string]any{"image": s.vmImage(m.OS)}},
		// The first-boot script is longer than KubeVirt takes inline: it is a Secret of the space.
		map[string]any{"name": "cloudinit", "cloudInitNoCloud": map[string]any{"secretRef": map[string]string{"name": m.Name + "-cloudinit"}}},
	}
	if m.OS != "alpine" {
		volumes[0] = map[string]any{"name": "root", "dataVolume": map[string]any{"name": m.Name + "-root"}}
	}
	for i, d := range m.Needs.Disks {
		name := fmt.Sprintf("data%d", i+1)
		// SATA, so the lesson's disks are /dev/sda, /dev/sdb… as in the browser's machines.
		disks = append(disks, map[string]any{"name": name, "disk": map[string]any{"bus": "sata"}})
		volumes = append(volumes, map[string]any{"name": name, "emptyDisk": map[string]any{"capacity": fmt.Sprintf("%dMi", d.SizeMB)}})
	}
	return s.vmiObject(m.Name, cpus, mem, disks, volumes, false)
}

// vmiObject wraps disks and volumes into a VMI on the pod network. The
// request is a fraction of the guest's memory, as the lab's pods are: the
// lessons' machines are mostly idle.
func (s *Server) vmiObject(name string, cpus, memMB int, disks, volumes []any, efi bool) map[string]any {
	domain := map[string]any{
		"cpu":    map[string]any{"cores": cpus},
		"memory": map[string]any{"guest": fmt.Sprintf("%dMi", memMB)},
		"resources": map[string]any{
			"requests": map[string]string{"cpu": "100m", "memory": fmt.Sprintf("%dMi", memMB/4)},
			"limits":   map[string]string{"cpu": fmt.Sprint(cpus), "memory": fmt.Sprintf("%dMi", memMB+512)},
		},
		"devices": map[string]any{
			"disks":      disks,
			"interfaces": []any{map[string]any{"name": "default", "masquerade": map[string]any{}}},
		},
	}
	if efi {
		domain["firmware"] = map[string]any{"bootloader": map[string]any{"efi": map[string]any{"secureBoot": false}}}
	}
	spec := map[string]any{
		"domain":   domain,
		"networks": []any{map[string]any{"name": "default", "pod": map[string]any{}}},
		"volumes":  volumes,
	}
	if s.cfg.NodeSelector != nil {
		spec["nodeSelector"] = s.cfg.NodeSelector
	}
	return map[string]any{
		"apiVersion": "kubevirt.io/v1", "kind": "VirtualMachineInstance",
		"metadata": map[string]any{"name": name, "labels": map[string]string{labelMachine: name, labelManaged: managedBy}},
		"spec":     spec,
	}
}

// kubeadmNet is the lessons' private network (f-kubeadm: cp-1 is 10.10.1.11), as dtlab has it.
const kubeadmNet = "lab"

// kubeadmMachines are the Ubuntu nodes of a kubeadm cluster: cp-1 and
// workers, on the lessons' addresses, so `kubeadm init` advertises an
// address the other nodes reach and lesson commands work as written.
func kubeadmMachines(c *SpecCluster) []SpecMachine {
	nic := func(host int) []SpecNIC {
		return []SpecNIC{{Network: kubeadmNet, Address: fmt.Sprintf("10.10.1.%d/24", host), MAC: fmt.Sprintf("52:54:00:d7:01:%02x", host)}}
	}
	out := []SpecMachine{{Name: "cp-1", OS: "ubuntu", CPUs: 2, MemoryMB: 2560, Needs: SpecNeeds{Kernel: true}, NICs: nic(11)}}
	for i := 1; i < c.Nodes; i++ {
		out = append(out, SpecMachine{Name: fmt.Sprintf("worker-%d", i), OS: "ubuntu", CPUs: 2, MemoryMB: 2048, Needs: SpecNeeds{Kernel: true}, NICs: nic(20 + i)})
	}
	return out
}
