# 13. The lab contract: one spec, many providers

[Русская версия](13-lab-contract.ru.md)

The course must work the same wherever its machines run: in an emulator in the tab, in the local lab `dtlab`, in a company's Kubernetes or on its own Linux servers. So a lesson or an exam does not say what runs its machines; it only describes the machines it needs, and checks read facts in one format, `dt.facts/v1`, wherever they come from. This document defines two things: the lab spec a lesson declares, and the provider interface every environment implements to run it.

## What lessons declare today

Each kind of practice describes machines in its own words. The `linux.lab` widget takes `RealLabProps` (`web/src/blocks/linux/reallab/spec.ts`): machine names, a v86 image profile (`lab-node`, `lab-installer`), disks, an address and setup commands. The `net.reallab` widget takes `NetLabSpec` (`web/src/blocks/networks/reallab/spec.ts`) with switch ports, VLANs and probes. Real-machine exams declare `RealLab` (`web/src/core/types.ts`): machines by role, a collector script, and a `dtlabUp` string, which is the command of one particular environment. The real-cluster stage (`k8s.real-check`) assumes a cluster exists. The server lab (`tools/server-lab`) knew only the `linux` and `kuberoot` templates. Every new environment therefore needed code of its own in every widget.

## The lab spec

`LabSpec` (`web/src/core/lab-spec.ts`) describes what is needed and nothing about what runs it.

| Field | Meaning |
|---|---|
| `machines[]` | machines: `name`, `role`, `os` (a class: `alpine` is Alpine with OpenRC and the lesson packages, `ubuntu` is Ubuntu 24.04 with systemd, `installer` is a blank machine with installer media), `needs` (`kernel`: its own modules and boot, `disks`: extra disks with sizes, `nested`: virtualisation inside), `cpus`, `memoryMB`, `setup[]`: root commands |
| `networks[]` | networks with fixed addresses: `name`, `cidr`; a machine's `nics[]` with `network`, `address`, `mac` and a switch port: `access` with a VLAN or `trunk` with a native VLAN and tagged ones |
| `cluster` | whether a Kubernetes cluster is needed: `nodes`, `flavour` (`kuberoot`: a ready cluster; `kubeadm`: nodes the learner turns into one) and the machine kubectl runs on |
| `facts` | what checks read: `dt.facts/v1` scopes (`net`, `listen`, `svc`, `blk`, `lvm`, `fw`…), files, probes between machines, the exam collector (`trainer-check-host.sh` or `trainer-check.sh`) |

Existing descriptions are not rewritten: `labSpecOf` beside `RealLabProps` and `NetLabSpec`, and `labSpecOfExam` for exams (`web/src/app/real/spec.ts`), turn them into a `LabSpec`, so lessons stay as they are. The `dtlabUp` string no longer decides anything about machines; it stays as a hint for those who run `dtlab` by hand.

## The provider interface

`LabProvider` (`web/src/engine/lab/provider.ts`) is what every environment does:

| Operation | What it does |
|---|---|
| `supports(spec)` | whether this environment can run the spec, and if not, why ("needs disks, and this Kubernetes has no KubeVirt") |
| `start(spec, key)` | creates the machines, or finds those made earlier for the same lesson, and returns a session |
| session: `machine(name)` | a machine with root `exec`, `facts(scopes)` in `dt.facts/v1`, a terminal and a `cmd.done` event |
| session: `reset()`, `destroy()` | put the machines back to the start, or remove them |

Facts are collected everywhere by the same scripts (`factsScript` and `labFactsScript` of `web/src/engine/v86`), and for exams by the same `trainer-check-host.sh`, so a check never knows which environment answered.

## Providers

**Browser.** v86 with the `lab-node` and `lab-installer` images and the `dt-switch` switch, kube.wasm and the simulators. It does everything that fits in the tab's memory, disks, LVM and VLANs included.

**dtlab.** The local lab on the learner's computer: Ubuntu machines at fixed addresses in `10.10.1.0/24`, kubeadm nodes and kuberoot. The page does not start them itself; it names the command to run and collects facts through dtlab's API (`/api/v1/facts`).

**Kubernetes.** The company's server lab (`tools/server-lab`) reads the spec, not lesson templates. A machine a container serves (class `alpine` without `needs`) becomes a pod of the `lab-node` image. Networks with fixed addresses need nothing from the cluster: each pod gets `NET_ADMIN`, and the controller creates a VXLAN interface over the pod network in it, names it `eth0`, gives it the spec's address and MAC, and implements each port's VLANs as separate VNIs. A `trunk` port gets a VLAN-filtering bridge inside the pod, so 802.1Q tags pass as through a switch. We chose this over Multus or KubeVirt's static addresses because it does not depend on the cluster's network plugin and works on a single-node k3s too. Machines that need more than a container (class `ubuntu`, or `needs` with a kernel or disks) and kubeadm nodes become KubeVirt virtual machines in the same namespace. Each boots a cloud image: Alpine from a container disk, Ubuntu from a CDI copy of the image on a 12 GB disk, so containerd and a cluster's images fit. Its cloud-init fetches `server-lab-agent` from the gateway and dials back with a token of the space, and from then on commands, terminals and facts reach the VM exactly as they reach a company's registered server. Lesson disks are empty SATA disks, so they appear as `/dev/sda`, `/dev/sdb`, as in the browser. A VM sits on the pod network behind KubeVirt's NAT, and the same VXLAN script gives it its lab cards: an Ubuntu VM keeps its uplink under its own name, an Alpine VM gives `eth0` to the lab card. A kubeadm cluster is three Ubuntu VMs, `cp-1`, `worker-1` and `worker-2`, with the lessons' addresses in `10.10.1.0/24`, and a kubelet the learner installs registers that address. A kuberoot node is a VM too: a pod of the kuberoot image writes the space's boot media with `mkimage`, CDI imports it, the VM boots it, and the gateway installs the node through kuberoot's node API and hands the admin kubeconfig to `learner`. There is no dtlab anywhere in it.

**Own Linux servers.** The company installs `server-lab-agent` on its machines. The agent dials the gateway over WebSocket with a token and reports the machine's name and OS class. The gateway lends such machines to learners' spaces and passes commands and terminals through the agent. A machine belongs to one space while it lives. When the space takes it, the agent saves `/etc`, the lessons' directories (`/srv`, `/home`, `/root`, `/opt`, `/usr/local`, cron) and the list of running services; when the space lets it go, the agent puts them back, stops the services the lesson started and ends the processes of accounts the lesson made. The company can add its own cleanup with the agent's `--reset` command, which runs after that.

The page sees Kubernetes and own servers alike: the gateway serves both, and the request's `provider` field or the lab's setting picks one.

## What covers what

| Block and practice | Browser | dtlab | Kubernetes | Own servers |
|---|---|---|---|---|
| Linux: `linux.lab` lessons without disks, Vim/Emacs | yes | — | yes, pods | yes |
| Linux: disks and LVM | yes | exam on `learner` | yes, Alpine VMs with SATA disks (KubeVirt) | yes, with a spare disk on the machine |
| Linux: installing an OS from media | yes | — | not yet: installer media in a VM | — |
| Networks: `net.reallab` with addresses and VLANs | yes | — | yes, VXLAN and bridges in pods and VMs | yes, if the machines share an L2 network |
| Networks: switch capture and line loss or delay | yes | — | yes: tcpdump and `tc netem` on each machine's lab card | yes, the same |
| Ubuntu exams (`real:`) | — | yes | yes, Ubuntu VMs (KubeVirt) | yes |
| Kubernetes: a ready cluster (`k8s.real-check`) | kube.wasm | yes | yes, a kuberoot VM (KubeVirt) | — |
| Kubernetes: kubeadm on several nodes | — | yes | yes, three Ubuntu VMs (KubeVirt) | yes |

## Next

Installer media in a KubeVirt VM, so the lesson on installing an OS runs on the company's Kubernetes too. An offline kuberoot node in the server lab: today its node pulls its images from the internet or from the registry mirror named in `kuberoot.kernelArgs`.
