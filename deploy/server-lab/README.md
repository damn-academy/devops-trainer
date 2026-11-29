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
  The chart installs a ValidatingAdmissionPolicy, GA since 1.30.
- Nodes, amd64 or arm64, that can pull from ghcr.io, or a mirror of the
  three images below in your own registry.
- For Kubernetes lessons only: `/dev/kvm` on the nodes, offered to pods by a
  device plugin. KubeVirt's (`devices.kubevirt.io/kvm`) works, and so does
  squat's generic-device-plugin (`squat.ai/kvm`). Without KVM leave
  `kuberoot.enabled=false`: Linux lessons still run on the server, and
  Kubernetes lessons stay in the browser or on the learner's laptop.
- A copy of the course site you serve yourself (`deploy/`).
- For SSO: an OIDC client at your issuer (Keycloak, Entra ID, Google, Dex)
  with the redirect URI `<lab address>/auth/callback`; a public client is
  enough, the lab uses PKCE.

## Images

All three are multi-arch (linux/amd64, linux/arm64) and pinned by digest in
`values.yaml`. `tools/server-lab/images/build.sh` builds them on an amd64
Alpine host without Docker, BuildKit or emulation and pushes them with crane.

| Image | What it is | Size (amd64) |
|---|---|---|
| `ghcr.io/damn-academy/server-lab` | the controller and gateway, on distroless | 9 MB |
| `ghcr.io/damn-academy/lab-node` | a lab machine: Alpine 3.24, OpenRC as PID 1, the lesson packages and upstream kubectl of the kuberoot release's Kubernetes version | 240 MB |
| `ghcr.io/damn-academy/kuberoot-host` | the `kr-1` pod: QEMU, UEFI firmware, dtlab, a kuberoot release and kubectl in dtlab's cache | 420 MB |

## Install

1. Sign-in. With SSO, create the OIDC client (see above). Without it, or in
   addition, make one invitation token per learner (at least 16 characters):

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

   If pods cannot reach the issuer at its public address (split-horizon
   DNS), set `auth.oidc.internalURL` to the address they can reach; the
   issuer name in tokens stays the public one.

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

4. Learners sign in from the lesson: with SSO the page opens the company's
   login in a window and gets the lab's session back (12 hours by default,
   `auth.sessionTTL`). With invitations, send each learner
   `https://academy.example.com/?lab-invite=<token>`; the page keeps the
   token in the browser and removes it from the address bar.

5. Check: open a lesson with machines (Linux → "How to serve a site to the
   neighbouring machine through nginx"), press "Run on the company's
   server", sign in, and the terminals of `web` and `client` open.

## Day to day

- Spaces: `kubectl get ns -l app.kubernetes.io/managed-by=damn-server-lab`.
  The namespace's annotations name the learner, the lesson and the last
  activity. Deleting the namespace removes the space.
- A space nobody used for `spaces.idle` (30 minutes) is removed; an open
  terminal keeps it alive. A learner who returns earlier finds the machines
  as they left them.
- Adding or revoking an invitation: edit the Secret; the lab rereads it.
  With SSO, access is whatever the issuer allows for the client; a space
  belongs to the token's subject, and the name shown is `auth.oidc.nameClaim`.
- Upgrades: `helm upgrade`. Running spaces keep their pods; new spaces use
  the new settings.

## Sizing

| Template | Per learner (request / limit) | 20 learners | 100 learners |
|---|---|---|---|
| Linux, two machines | 50m CPU, 64 MiB / 1 CPU, 512 MiB per machine | 4 CPU, 6 GiB | 16 CPU, 26 GiB |
| kuberoot | 0.5 CPU, 2.5 GiB / 2 CPU, 3.5 GiB | 20 CPU, 50 GiB | 100 CPU, 250 GiB |

On the workshop cluster a two-machine Linux space was ready in 8 seconds
with the image already on the node, and a kuberoot space in about 95
seconds, 18 of them the first pull of its image on that node.

## Without internet

Copy the three images into your registry (`crane copy` keeps both
architectures), point `image.repository`, `linux.image` and
`kuberoot.image` at the copies, and set `spaces.internet=false`: machines
then reach only each other and DNS.

- Linux machines need nothing else: their packages are in the image.
- The kuberoot node boots without any download: the image carries the
  kuberoot release and, in dtlab's cache, kubectl of the release's
  Kubernetes version, and `kr-init` runs `dtlab up --offline` (also
  `DTLAB_OFFLINE=1`), which refuses every download and names the file it
  misses.
- Its pods start without internet too (kuberoot-host 0.2.0 and later). The
  image carries an image archive for its architecture
  (`tools/server-lab/images/mirror-pack`): the pause image, the
  distribution's packages (CoreDNS, local-path, metrics-server) with their
  charts, images and signed index, the course's images
  (`ghcr.io/damn-academy/trainer/{web,client,hog,job}`) and `nginx:alpine`
  and `redis:8-alpine`. dtlab's agent serves it as a read-only registry and
  boots the node with `kuberoot.registry-mirror`, so containerd and the
  package manager pull from it. An image outside the archive still needs the
  internet; add it to `ARCHIVE_IMAGES` in `build.sh`.
- On the workshop cluster with `spaces.internet=false` a kuberoot space was
  ready in 98 seconds, the node Ready at 100, CoreDNS running at 141, and the
  kubectl task (a Deployment of `trainer/web:1.0` with two ready pods and a
  Service with both endpoints) done at 143, on kuberoot-host 0.2.0 (kuberoot
  v0.2.0).

## Security

What the lab's ServiceAccount may do, exactly:

| Where | Permissions | Why |
|---|---|---|
| cluster | namespaces: get, list, create, patch, delete | create spaces, mark activity, remove idle ones |
| cluster | rolebindings: create | bind the space role in a new space |
| cluster | clusterroles: bind, only `<release>-space` | the same, without holding that role anywhere |
| each space, through its RoleBinding | pods, services, resourcequotas: get, list, create, delete; pods/exec: get, create; networkpolicies: get, list, create, delete | run the machines, open terminals, collect facts |

RBAC cannot limit a ClusterRole to some namespaces, so the
ValidatingAdmissionPolicy `<release>-spaces` does it: requests from the
lab's account to create, change or delete a namespace pass only for names
starting with `<spaces.prefix>-` that carry the label
`app.kubernetes.io/managed-by=damn-server-lab`, and RoleBindings only in
such namespaces and only to the space role. The account cannot exec into,
read or create pods anywhere else, read Secrets, or bind any other role.

- Learners are root inside their machines, not on the nodes: machines are
  ordinary unprivileged pods; the kuberoot pod gets `/dev/kvm` only. With
  `spaces.userNamespaces=true` (Linux 6.3+, containerd 2+, user namespaces
  allowed on the nodes) root in a machine maps to an unprivileged user on
  the node.
- The network policy lets a space's machines talk to each other, to DNS and
  to the internet, and not to private networks: other spaces, cluster
  services and the API server are out of reach.
- SSO: the gateway verifies the ID token's signature (RS256 or ES256, keys
  from the issuer's JWKS), issuer, audience, expiry and nonce, and posts its
  own session token only to the course origins in `courseOrigins`. The
  session is signed with a key the chart generates once and keeps in the
  Secret `<release>-session`.
