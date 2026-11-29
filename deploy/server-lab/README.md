# Server lab

[Русская версия](README.ru.md)

The server lab runs the course's practice machines on your own Kubernetes
instead of in learners' browsers or laptops. Each learner who starts a lab
gets a learning space of their own: a namespace with a quota and a network
policy, Alpine machines for the Linux lessons and, for the Kubernetes
lessons, a real one-node kuberoot cluster. The terminal opens on the lesson
page and goals pass by the machines' state, as in the browser. How it works
and why: [design/12-server-lab.md](../../design/12-server-lab.md).

## What you need

- Kubernetes 1.30 or newer (a single-node k3s will do for a small group),
  with a NetworkPolicy-aware network plugin (Cilium, Calico, k3s's own).
- Nodes that can pull `alpine:3.24` and reach the Alpine package mirror,
  or your own mirror of both (see "Without internet").
- For Kubernetes lessons only: `/dev/kvm` on the nodes, offered to pods by a
  device plugin. KubeVirt's (`devices.kubevirt.io/kvm`) works, and so does
  squat's generic-device-plugin (`squat.ai/kvm`). Without KVM leave
  `kuberoot.enabled=false`: Linux lessons still run on the server, and
  Kubernetes lessons stay in the browser or on the learner's laptop.
- A copy of the course site you serve yourself (`deploy/`).

## Install

1. Invitations. Make one token per learner (at least 16 characters):

   ```sh
   for u in maria ivan; do echo "$(openssl rand -hex 16) $u"; done > invites
   kubectl create namespace server-lab
   kubectl -n server-lab create secret generic server-lab-invites --from-file=invites
   ```

2. The chart:

   ```sh
   helm install server-lab deploy/server-lab -n server-lab \
     --set auth.existingSecret=server-lab-invites \
     --set 'courseOrigins={https://academy.example.com}' \
     --set ingress.enabled=true --set ingress.host=lab.example.com \
     --set ingress.tlsSecret=lab-tls \
     --set site.url=https://lab.example.com \
     --set kuberoot.enabled=true          # only with KVM
   ```

3. Tell the course site about the lab. The chart renders the ConfigMap
   `server-lab-site` with `server-lab.json`; mount it next to the site's
   `index.html` in the namespace of the site (copy the ConfigMap there if
   the site lives elsewhere):

   ```yaml
   # in the web Deployment of deploy/devops-trainer.yaml
   volumeMounts:
     - {name: server-lab, mountPath: /usr/share/nginx/html/server-lab.json, subPath: server-lab.json}
   volumes:
     - {name: server-lab, configMap: {name: server-lab-site}}
   ```

4. Send each learner the site address with their token:
   `https://academy.example.com/?lab-invite=<token>`. The page keeps the token
   in the browser and removes it from the address bar. A learner who opens
   the site without the link is asked for the code when starting a lab.

5. Check: open a lesson with machines (Linux → "How to serve a site to the
   neighbouring machine through nginx"), press "Run on the company's
   server", and in a minute the terminals of `web` and `client` open.

## Day to day

- Spaces: `kubectl get ns -l app.kubernetes.io/managed-by=damn-server-lab`.
  The namespace's annotations name the learner, the lesson and the last
  activity. Deleting the namespace removes the space.
- A space nobody used for `spaces.idle` (30 minutes) is removed; an open
  terminal keeps it alive. A learner who returns earlier finds the machines
  as they left them.
- Adding or revoking a learner: edit the Secret; the lab rereads it.
- Upgrades: `helm upgrade`. Running spaces keep their pods; new spaces use
  the new settings.

## Sizing

| Template | Per learner (request / limit) | 20 learners | 100 learners |
|---|---|---|---|
| Linux, two machines | 50m CPU, 64 MiB / 1 CPU, 512 MiB per machine | 4 CPU, 6 GiB | 16 CPU, 26 GiB |
| kuberoot | 0.5 CPU, 2.5 GiB / 2 CPU, 3.5 GiB | 20 CPU, 50 GiB | 100 CPU, 250 GiB |

A Linux machine is ready in 20–40 seconds while it installs its packages
(seconds with a prebuilt image); a kuberoot space in about two minutes.

## Without internet

Mirror into your registry: the chart's image, `alpine:3.24` (or a prebuilt
machine image with `linux.packages` empty), `debian:bookworm` (or an image
with `qemu-system-x86 qemu-utils ovmf socat curl`), and serve the dtlab
binary, kubectl and a kuberoot release from an internal web server; then set
`linux.image`, `kuberoot.image`, `kuberoot.dtlabURL`, `kuberoot.kubectlURL`
and `kuberoot.dtlabArgs="--kuberoot http://mirror.internal/kuberoot/"`.

## Security

- The lab's ServiceAccount can create and delete namespaces and exec into
  pods cluster-wide, because Kubernetes RBAC cannot limit a ClusterRole to
  namespaces with a label; the program itself only touches namespaces it
  labelled. Install it in a cluster (or vcluster) dedicated to training if
  that is not acceptable.
- Learners are root inside their machines, not on the nodes: machines are
  ordinary unprivileged pods; the kuberoot pod gets `/dev/kvm` only. With
  `spaces.userNamespaces=true` (Linux 6.3+, containerd 2+, user namespaces
  allowed on the nodes) root in a machine maps to an unprivileged user on
  the node.
- The network policy lets a space's machines talk to each other, to DNS and
  to the internet, and not to private networks: other spaces, cluster
  services and the API server are out of reach.
- OIDC sign-in is a hook in this version (`auth.mode=oidc` refuses to
  start); use invitations.
