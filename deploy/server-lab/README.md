# Server lab

English · [Русский](README.ru.md)

The server lab runs the course's practice machines on your own Kubernetes instead of in learners' browsers or laptops. Each learner who starts a lab gets a learning space of their own: a namespace with a quota and a network policy, Alpine machines for the Linux lessons and, for the Kubernetes lessons, a real one-node kuberoot cluster. The terminal opens on the lesson page and goals pass by the machines' state, as in the browser. This directory is the Helm chart that installs it; the program it runs is [`tools/server-lab`](../../tools/server-lab/README.md). How it works and why: [design/12-server-lab.md](../../design/12-server-lab.md).

## What it can do

- Linux and network lessons run on the server in pods, with lab networks, fixed addresses and VLANs.
- With KubeVirt, machines that need more than a container run as virtual machines: Ubuntu exams, lesson disks and LVM, installing an OS from media, kubeadm nodes and the kuberoot node.
- Learners sign in with the company's SSO (OIDC), with invitation tokens, or with both.
- The company's own Linux servers can be lent to learners' spaces through `server-lab-agent` (see [Registered servers](#registered-servers)).
- A space that nobody used for 30 minutes is removed, and the lab works without internet when the images are mirrored.

What the lab cannot do follows from the cluster. Without KubeVirt only the pod-based lessons run on the server, and the rest stays in the browser or on the learner's laptop. The kuberoot node needs KVM on the nodes. Installer machines need amd64 nodes, because the lesson's media boots with BIOS GRUB on amd64.

## How it works

The chart deploys one Deployment of the gateway and controller with a Service and, optionally, an Ingress. It also creates the RBAC described under [Security](#security), the ValidatingAdmissionPolicy `<release>-spaces` with its binding (`templates/policy.yaml`), the Secret `<release>-session` with the session key generated once, Secrets for invitations and agent tokens when they are given in values, and the ConfigMap `<release>-site` with `server-lab.json` for the course site. `values.yaml` sets the controller's `SL_*` variables in `templates/deployment.yaml`.

### Images

All of them are multi-arch (linux/amd64, linux/arm64) and pinned by digest in `values.yaml`. `tools/server-lab/images/build.sh` builds them on an amd64 Alpine host without Docker, BuildKit or emulation and pushes them with crane.

| Image | What it is | Size (amd64) |
|---|---|---|
| `ghcr.io/damn-academy/server-lab` | the controller and gateway, on distroless | 9 MB |
| `ghcr.io/damn-academy/lab-node` | a lab machine: Alpine 3.24, OpenRC as PID 1, the lesson packages and upstream kubectl of the kuberoot release's Kubernetes version | 240 MB |
| `ghcr.io/damn-academy/kuberoot-host` | the `kr-1` pod: QEMU, UEFI firmware, dtlab, a kuberoot release and kubectl in dtlab's cache | 420 MB |
| `ghcr.io/damn-academy/lab-netpol` | the NetworkPolicy agent the Kubernetes lessons' clusters run (`tools/server-lab/netpol`); kuberoot nodes pull it from kuberoot-host's archive | 10 MB |

For KubeVirt machines the lab also uses `ghcr.io/damn-academy/alpine-disk`, `ghcr.io/damn-academy/installer-disk` and the Ubuntu container disk `quay.io/containerdisks/ubuntu:24.04`. Registered servers run `ghcr.io/damn-academy/server-lab-agent` or the binary from that image.

### Security

What the lab's ServiceAccount may do, exactly:

| Where | Permissions | Why |
|---|---|---|
| cluster | namespaces: get, list, create, patch, delete | create spaces, mark activity, remove idle ones |
| cluster | rolebindings: create | bind the space role in a new space |
| cluster | clusterroles: bind, only `<release>-space` | the same, without holding that role anywhere |
| each space, through its RoleBinding | pods, services, resourcequotas: get, list, create, delete; pods/exec: get, create; networkpolicies: get, list, create, delete; secrets: create, delete; KubeVirt virtualmachineinstances and CDI datavolumes: get, list, create, delete; virtualmachineinstances/pause and /unpause: update | run the machines and VMs (a Secret carries a VM's first-boot script), open terminals, collect facts, switch a further kuberoot node off and on for a lesson |

RBAC cannot limit a ClusterRole to some namespaces, so the ValidatingAdmissionPolicy `<release>-spaces` does it: requests from the lab's account to create, change or delete a namespace pass only for names starting with `<spaces.prefix>-` that carry the label `app.kubernetes.io/managed-by=damn-server-lab`, and RoleBindings only in such namespaces and only to the space role. The account cannot exec into, read or create pods anywhere else, read Secrets, or bind any other role.

- Learners are root inside their machines, not on the nodes: machines are ordinary unprivileged pods, and the kuberoot pod gets `/dev/kvm` only. With `spaces.userNamespaces=true` (Linux 6.3+, containerd 2+, user namespaces allowed on the nodes) root in a machine maps to an unprivileged user on the node.
- The network policy lets a space's machines talk to each other, to DNS and to the internet, and not to private networks: other spaces, cluster services and the API server are out of reach.
- SSO: the gateway verifies the ID token's signature (RS256 or ES256, keys from the issuer's JWKS), issuer, audience, expiry and nonce, and posts its own session token only to the course origins in `courseOrigins`. The session is signed with a key the chart generates once and keeps in the Secret `<release>-session`.

## Using it on its own

The server lab's page in the course's sandbox section is <https://damn.academy/#/sandbox/serverlab>.

### What you need

- Kubernetes 1.30 or newer (a single-node k3s will do for a small group), with a NetworkPolicy-aware network plugin (Cilium, Calico, k3s's own). The chart installs a ValidatingAdmissionPolicy, GA since 1.30.
- Nodes, amd64 or arm64, that can pull from ghcr.io, or a mirror of the images above in your own registry.
- For machines that need more than a container (Ubuntu exams, lesson disks and LVM, installing an OS from media, kubeadm nodes, the kuberoot node): KubeVirt with CDI on the cluster, and `kubevirt.enabled=true`. Any KubeVirt works, a plain upstream install as well as Cozystack's: the lab creates VirtualMachineInstances on the pod network with masquerade, container disks and empty disks, a DataVolume per Ubuntu machine, and nothing that needs Multus or a second network. CDI needs a default StorageClass with ReadWriteOnce volumes. Without KubeVirt leave both `kubevirt.enabled` and `kuberoot.enabled` false: Linux and network lessons still run on the server in pods, and the rest stays in the browser or on the learner's laptop.
- A copy of the course site you serve yourself (`deploy/`).
- For SSO: an OIDC client at your issuer (Keycloak, Entra ID, Google, Dex) with the redirect URI `<lab address>/auth/callback`; a public client is enough, the lab uses PKCE.

### Install

1. Sign-in. With SSO, create the OIDC client (see above). Without it, or in addition, make one invitation token per learner (at least 16 characters):

   ```sh
   for u in maria ivan; do echo "$(openssl rand -hex 16) $u"; done > invites
   kubectl create namespace server-lab
   kubectl -n server-lab create secret generic server-lab-invites --from-file=invites
   ```

2. The chart:

   ```sh
   helm install server-lab deploy/server-lab -n server-lab --create-namespace \
     --set 'courseOrigins={https://academy.example.com}' \
     --set site.url=https://lab.example.com \
     --set ingress.enabled=true --set ingress.host=lab.example.com --set ingress.tlsSecret=lab-tls \
     --set auth.oidc.issuer=https://sso.example.com/realms/academy \
     --set auth.oidc.clientID=server-lab \
     --set auth.existingSecret=server-lab-invites \
     --set kuberoot.enabled=true          # only with KVM
   ```

   If pods cannot reach the issuer at its public address (split-horizon DNS), set `auth.oidc.internalURL` to the address they can reach; the issuer name in tokens stays the public one.

3. Tell the course site about the lab. The chart renders the ConfigMap `server-lab-site` with `server-lab.json`; mount it next to the site's `index.html` in the namespace of the site (copy the ConfigMap there if the site lives elsewhere):

   ```yaml
   # in the web Deployment of deploy/devops-trainer.yaml
   volumeMounts:
     - {name: server-lab, mountPath: /usr/share/nginx/html/server-lab.json, subPath: server-lab.json}
   volumes:
     - {name: server-lab, configMap: {name: server-lab-site}}
   ```

4. Learners sign in from the lesson: with SSO the page opens the company's login in a window and gets the lab's session back (12 hours by default, `auth.sessionTTL`). With invitations, send each learner `https://academy.example.com/?lab-invite=<token>`; the page keeps the token in the browser and removes it from the address bar.

5. Check: open a lesson with machines (Linux → "How to serve a site to the neighbouring machine through nginx"), press "Run on the company's server", sign in, and the terminals of `web` and `client` open.

### Registered servers

The company's own Linux servers can serve as machines too (the `byo` provider, [design/13-lab-contract.md](../../design/13-lab-contract.md)). Each runs `server-lab-agent` with one of the tokens in `agents.tokens` (or in a Secret named by `agents.existingSecret`, with the key `tokens` and one `token note` per line) and dials the lab; spaces borrow the servers by OS class. With no tokens there are no registered servers. How to run the agent is described in [`tools/server-lab/README.md`](../../tools/server-lab/README.md).

### Day to day

- Spaces: `kubectl get ns -l app.kubernetes.io/managed-by=damn-server-lab`. The namespace's annotations name the learner, the lesson and the last activity. Deleting the namespace removes the space.
- A space nobody used for `spaces.idle` (30 minutes) is removed; an open terminal keeps it alive. A learner who returns earlier finds the machines as they left them.
- Adding or revoking an invitation: edit the Secret; the lab rereads it. With SSO, access is whatever the issuer allows for the client; a space belongs to the token's subject, and the name shown is `auth.oidc.nameClaim`.
- Upgrades: `helm upgrade`. Running spaces keep their pods; new spaces use the new settings.

### Upgrading from chart 0.7.0

Chart 0.7.1 (gateway 0.5.1) upgrades the agents of registered servers that cannot update themselves, those from gateway 0.3.0 and before, so nothing has to be done on the servers after `helm upgrade` (see [`tools/server-lab/README.md`](../../tools/server-lab/README.md)). It changes no value.

### Upgrading from chart 0.6.0

Chart 0.7.0 (gateway 0.5.0, kuberoot-host 0.4.0) runs the Kubernetes lessons' CI and GitOps tasks on the server too: a push from the lesson's terminal reaches a Git server in the learner's space, the pipeline's jobs run there and deploy into the space's cluster, and Argo CD in that cluster follows the space's repositories. `helm upgrade` is the whole procedure; it changes no value, and spaces created before it keep running, although only a space started anew gets the new services.

- The kuberoot media pod also serves the space's training forge, `https://forge.edu/<group>/<name>.git`, the address the lessons' repositories have (`server-lab-agent --forge`, Git's own `git http-backend`; a repository is created on its first push), and a registry for the images the lessons' pipelines build, `registry.forge.edu`. Only repositories under that name take pushes; the node pulls them back through its registry mirror, which is the same server, so the archive it depends on cannot be overwritten.
- The learner machine resolves `forge.edu` and `registry.forge.edu` to the media pod, with or without internet, trusts the space's CA as before and keeps it in `/etc/dt/space-ca.crt` for the cluster's Argo CD.
- kuberoot-host 0.4.0 carries `git` for the forge, Argo CD 3.1.9's images (`quay.io/argoproj/argocd:v3.1.9`, `public.ecr.aws/docker/library/redis:7.2.11-alpine`) in the node's archive and Argo CD's core install among the files served without internet. With kuberoot-host 0.3.0 the forge answers that the image has no git, and the CI and GitOps tasks fail on the server.
- The pipeline's jobs run on the learner machine, as GitLab Runner's shell executor runs them, with the job's variables as their whole environment; `docker build` and `docker push` in them build the image from the Dockerfile's base and its `COPY` without a container engine (`RUN` is refused). Nothing in the chart changes for it.
- A space whose namespace is being removed (it stayed idle, or was closed) answers `404` to its learner, and the page asks for a new one until the old one is gone, instead of working on a space that is going away.

### Upgrading from chart 0.5.0

Chart 0.6.0 (gateway 0.4.0, kuberoot-host 0.3.0) runs the Kubernetes lessons' terminals on the server ("On the company's server" above a lesson terminal). Everything it adds is backward compatible with the installed version: `helm upgrade` is the whole procedure, and spaces created before it keep running.

- The kuberoot node's VM has a fixed MAC, `02:6b:72:00:00:01`, so the node is named `kuberoot-000001`, the name the lessons' checks expect. Spaces created by gateway 0.3.0 keep their node's old name until they are closed and started again.
- A kuberoot cluster can have up to three nodes (`cluster.nodes` 1–3 in the lab spec): kr-1 is the control plane, and kr-2, kr-3 are installed from the same media and joined to it through kuberoot's node API (a JoinTicket on kr-1, the Membership it gives applied on the node). The nodes of such a cluster are bridged to the pod network, so each VM has its pod's address and the nodes reach each other directly; on Kube-OVN each VM keeps its MAC through the `ovn.kubernetes.io/mac_address` annotation. A one-node cluster stays behind KubeVirt's masquerade as before.
- `POST /api/v1/spaces/{id}/power` with `{"machine": "kr-2", "on": false}` pauses a further node's VM and `"on": true` resumes it (the trainer's `cluster power off|on worker-2`). It needs the space role's new rule on `virtualmachineinstances/pause` and `/unpause`, which `helm upgrade` adds; existing spaces bind the same role and get it too.
- The course's own Helm repository, `https://charts.example.test` (tools/trainer-charts), is served in every space, with or without internet; it comes with kuberoot-host 0.3.0, and an older image without it is skipped.
- kuberoot-host 0.3.0 carries the lessons' images under the names the lessons use (`docker.io/trainer/web:1.0` and so on, copied from `ghcr.io/damn-academy/trainer`), the Docker Hub tags the tab's node has, and the images of the add-ons the server's cluster installs (the CSI hostpath driver and kube-network-policies).
- A new image, `ghcr.io/damn-academy/lab-netpol`, enforces NetworkPolicies on the kuberoot nodes with plain nftables rules: kuberoot's kernel has no NFQUEUE, which the usual agents need. The page installs it into each cluster; kuberoot-host 0.3.0 carries it, so the nodes need no registry for it.
- Standard input of `POST /api/v1/spaces/{id}/exec` larger than 4 KiB arrived without a byte at each 4 KiB boundary; the gateway now sends it in frames of 1 KiB.

The page needs gateway 0.4.0 for its Kubernetes terminals: with 0.3.0 one-node exercises start, but the node's name does not match the checks, and exercises with several nodes are refused.

### Sizing

| Template | Per learner (request / limit) | 20 learners | 100 learners |
|---|---|---|---|
| Linux, two machines (pods) | 50m CPU, 64 MiB / 1 CPU, 512 MiB per machine | 4 CPU, 6 GiB | 16 CPU, 26 GiB |
| A VM machine (Alpine with disks, Ubuntu exam) | 0.1 CPU, 256 MiB / 1 CPU, 1.5 GiB; Ubuntu also a 12 GB volume | 20 CPU, 30 GiB | 100 CPU, 150 GiB |
| kubeadm, three Ubuntu VMs | 0.3 CPU, 1.7 GiB / 6 CPU, 8 GiB; three 12 GB volumes | 120 CPU, 160 GiB | 600 CPU, 800 GiB |
| kuberoot VM | 0.1 CPU, 640 MiB / 2 CPU, 3 GiB; a 2 GB volume | 40 CPU, 60 GiB | 200 CPU, 300 GiB |
| Installer machine (amd64 nodes) | 0.1 CPU, 128 MiB / 1 CPU, 1 GiB | 20 CPU, 20 GiB | 100 CPU, 100 GiB |

Limits matter more than requests here: the guests are mostly idle, but a kubeadm cluster pulling its images does use its cores. The 20 and 100 columns are the limits summed, the worst case.

Timings on the workshop cluster, images already on the node: a two-machine Linux space of pods in 8 seconds; an Alpine VM with a lesson disk and a lab network, together with a pod on the same network, in 52 seconds; an Ubuntu exam machine in about 90 seconds; three kubeadm nodes in about two minutes (the CDI copies of the image take most of it), after which the lesson's preparation took 29 seconds and `kubeadm init` 17; a kuberoot node, from writing its media to an installed node with the learner's kubeconfig, in about two minutes; an installer machine on its live media in about 45 seconds, its installation by the lesson's commands in under a minute, and the reboot into the installed system's `login:` in about 20 seconds.

### Without internet

Copy the images into your registry (`crane copy` keeps both architectures): server-lab, lab-node, kuberoot-host, and for KubeVirt machines alpine-disk, installer-disk and the Ubuntu container disk. Point the chart's image values at the copies and set `spaces.internet=false`: machines then reach only each other, the gateway and DNS.

- Linux machines need nothing else: their packages are in the image, and an installer machine installs from its own media.
- The kuberoot node needs no download either. kuberoot-host carries the kuberoot release, from which the space's media pod writes the boot media, and an image archive for its architecture (`tools/server-lab/images/mirror-pack`): the pause image, the distribution's packages with their charts, images and signed index, the course's images (`ghcr.io/damn-academy/trainer/{web,client,hog,job}`), and what the cluster lessons pull (`nginx:alpine`, `redis:8-alpine`, `redis:8`, `traefik:v3.8.0`, `podinfo:6.17.0`). The media pod serves the archive as a read-only registry and writes `kuberoot.registry-mirror` onto the media itself, so containerd and the package manager pull from it; `kuberoot.kernelArgs` stays for arguments of your own.
- The lessons' Helm repositories and the files they fetch by URL (Traefik and podinfo charts, the Gateway API definitions) are copied into kuberoot-host as well (`OFFLINE_CHARTS` and `OFFLINE_FILES` in `build.sh`). The media pod serves them over HTTPS under their public host names with a certificate from a CA made in the space, and in a space without internet the gateway points those names on `learner` at it and adds the CA to its trust store. The lesson's `helm repo add` and `kubectl apply -f https://...` commands therefore run as written, and lab-node carries Helm. Something a new lesson fetches still needs adding to those lists.
- On the workshop cluster with `spaces.internet=false` (kuberoot-host 0.2.1, kuberoot v0.2.0) the kuberoot space handed the learner its kubeconfig after about 160 seconds, and the stage's steps, from the Gateway API definitions and Traefik to podinfo and the database in a StatefulSet, took about a minute more; all nine checks of `k8s-2.single-node` passed.

## Tests

CI (`.github/workflows/checks.yml`) runs `helm lint deploy/server-lab` and `helm template server-lab deploy/server-lab`, which render the chart with its default values. The program the chart runs is checked with `go test ./...` in `tools/server-lab`. Step 5 of the installation is the check of a real install.

## Contributing

The chart lives in `deploy/server-lab`, and the program it configures lives in `tools/server-lab`: a new value usually means a new `SL_*` variable in `templates/deployment.yaml` and in `loadConfig` of `tools/server-lab/main.go`. Before sending a change, `helm lint deploy/server-lab` and `helm template server-lab deploy/server-lab` must pass, and `go test ./...` in `tools/server-lab` when the program changes. The general rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

## License

Apache License 2.0, see [LICENSE](../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) organization on GitHub, and contributions are welcome.
