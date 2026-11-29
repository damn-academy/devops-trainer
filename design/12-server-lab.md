# 12. The server lab

[Русская версия](12-server-lab.ru.md)

The course runs in the browser, and at some stages a learner needs a real machine or a real cluster, which today comes from the local lab `dtlab` (`lab/DESIGN.md`). A company or a school that deploys the course itself (`deploy/`) needs more: learners' laptops differ, and the administrators want practice to run on their own servers. The server lab is an open component installed with one Helm chart into an ordinary Kubernetes, a single-node k3s for a small team included, and it gives every learner a learning space of their own for the length of a lesson. The lesson page stays the same: the "where to run" choice gains "on the company's server" next to "in the browser" and "in the dtlab lab", the terminal opens on the page itself, and goals pass on the machine's state with the same checks.

## Design

A learner's space is a namespace of its own, `dsl-<learner>-<lesson>`, with a quota, default resource limits and a network policy that admits only the lab's gateway and traffic between the space's own machines. The first version has no CRD: the namespace with its labels and annotations (`server-lab.damn.academy/user`, `.../template`, `.../last-active`) is the record of the space, so an administrator sees and removes spaces with plain `kubectl`.

The whole server side is one Go program, `server-lab` (`tools/server-lab/`), in one Deployment. It creates and deletes spaces, opens terminals and runs service commands, and once a minute deletes spaces where nothing happened for longer than the idle time (30 minutes by default). A terminal is a WebSocket from the page to the gateway, which joins it to an `exec` into the machine's pod through the Kubernetes API, so machines have neither SSH nor open ports. A service command is the same `exec`, as root and without a terminal.

The page, not the server, collects the facts for checks. It sends the machine the same scripts as in v86 (`factsScript` and `labFactsScript` from `web/src/engine/v86/protocol.ts` and `lab-facts.ts`) and parses the answer with the same functions, and for the real-machine stages it passes on standard input the same `trainer-check.sh` that `dtlab` runs over SSH. The server therefore knows no lesson, and neither lessons nor checks are rewritten. The machines' prompt carries the same invisible `OSC 777` marker as in the browser, so `PromptTracker` records the learner's commands and reports the end of each one.

The page learns about the lab from the site's settings file `server-lab.json` next to `index.html`: the lab's address and the way to sign in. Without that file there is no "on the company's server" choice, and the course works as before. Sign-in comes in two kinds. Invitations suit a school without single sign-on: the administrator puts a list of "token: learner name" into a Secret and hands out links like `…/#/?lab-invite=<token>`. OIDC suits a company with SSO: the page opens the issuer's sign-in window (Keycloak, Entra ID, Google, Dex), the gateway runs the authorization code flow with PKCE, verifies the ID token against the issuer's keys and hands the page a session of its own, and a space belongs to the token's subject. Both ways work at once.

## Machines per block

| What the lesson needs | Template | Runs as | Privileges |
|---|---|---|---|
| Linux, services, the machine's network, SSH, Ansible, editors (lessons with `linux.lab` and `v86.editor`) | `linux`: a pod per machine, an Alpine image with the package set of `lab-node` in `web/scripts/build-lab-image.mjs`, OpenRC as PID 1 | container | none; the pod's user namespace (`hostUsers: false`) where the kernel supports it |
| Kubernetes after the install stage (e-real, deploys, GitOps, monitoring) | `kuberoot`: a `learner` machine with kubectl and a `kr-1` pod in which `dtlab` runs a real kuberoot node in QEMU | VM inside an ordinary pod | the `/dev/kvm` device through a device plugin, no `privileged` |
| Disks, LVM, installing an OS, VLANs on the switch, kubeadm on three nodes, exams on Ubuntu machines | `dtlab`: a pod in which `dtlab up` with the exam's profile (`RealLab.dtlabUp`) starts the same VMs as on a laptop | VM inside an ordinary pod | `/dev/kvm` |

Containers serve everything that does not touch the kernel: they start in seconds, take tens of megabytes and ask nothing of the cluster but Kubernetes. The image is Alpine with OpenRC rather than Ubuntu with systemd because the browser Linux lessons are written for Alpine (`rc-service`, `/run/openrc` in `lab-facts.ts`), and the same package set gives the same facts. The machines of a space find each other by name (`curl http://web/`): every machine has a headless Service of its name. Pods do not have the lessons' addresses such as `10.0.0.11`, and lessons that need exactly those run in the `dtlab` template.

VMs are run not by KubeVirt but by `dtlab` inside a pod: the same program, the same images (Ubuntu 24.04 minimal, kuberoot `edge`), the same `10.10.1.0/24` network with a user-space switch and the same fact collection as on a learner's laptop, while the cluster needs only `/dev/kvm`. KubeVirt would ask the company to install an operator, CDI and Multus for the network between nodes, and the course would get a second launch path with other facts. Without KVM the `kuberoot` and `dtlab` templates are off, and the page offers the browser or the laptop for those lessons. The learner's cluster is kuberoot, as everywhere in the course, not vCluster or k3s in a pod: vCluster gives no real node (`kubectl get nodeservices`, the kubelet, containerd), k3s in a pod needs `privileged`, and Kamaji is built for worker nodes that are machines.

## Install and upgrade

`helm install server-lab deploy/server-lab -n damn-server-lab --create-namespace` installs the Deployment, a ServiceAccount, two roles, an admission policy, a Secret with the invitations and the session key, and an Ingress. The controller's rights are narrow: cluster-wide it may only manage namespaces and bind the space role in them, and it gets pods, services and `pods/exec` only inside each space, through a RoleBinding it creates with the space. A ValidatingAdmissionPolicy lets these requests through only for namespaces with the `dsl-` prefix and the lab's label; the exact permissions are listed in `deploy/server-lab/README.md`. The values set the course site's address (for CORS), the lab's own address, the images, the idle time and the template sizes. For the course site to see the lab, its nginx mounts `server-lab.json` (the chart's `site.config` value prints a ready ConfigMap). For an install without internet every image is listed in one list of the chart's values and copied to the company's registry, and `dtlab` gets a mirror of the kuberoot release through `--kuberoot` (`lab/DESIGN.md` §9). An upgrade is `helm upgrade`: learners' spaces live in their own namespaces and the upgrade leaves them alone, while new spaces are created from the new images.

## Resources

| Template | Per learner (request / limit) | 20 learners at once | 100 learners |
|---|---|---|---|
| `linux`, two machines | 50m CPU, 64 MiB / 1 CPU, 512 MiB per machine | 4 CPU, 6 GiB | 16 CPU, 26 GiB |
| `kuberoot` | 0.5 CPU, 2.5 GiB / 2 CPU, 3.5 GiB | 20 CPU, 50 GiB | 100 CPU, 250 GiB |
| `dtlab`, three kubeadm nodes | 3 CPU, 6.5 GiB / 6 CPU, 7 GiB | 60 CPU, 130 GiB | usually not needed: exams are scheduled |

The figures for 20 and 100 learners are requests with a third added for peaks. The gateway needs 0.2 CPU and 128 MiB for a hundred open terminals. Machines and the kuberoot node start from prebuilt images (`ghcr.io/damn-academy/lab-node` and `kuberoot-host`, amd64 and arm64), so on the workshop cluster a two-machine Linux space was ready in 8 seconds and a kuberoot space in about a minute and a half.

## What to ask an adopter

Which Kubernetes and which version it runs (pod user namespaces depend on it), whether its nodes have KVM, whether it has SSO and which, how many learners will work at once, whether the install must work without internet, and which course blocks it starts with.
