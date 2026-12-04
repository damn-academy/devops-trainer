# server-lab

English · [Русский](README.ru.md)

server-lab runs the course's practice machines on a company's own Kubernetes or on its own Linux servers instead of in the learner's browser or laptop. It is one Go program, the gateway and controller: it signs learners in, creates a learning space for each lesson a learner starts, opens terminals into the space's machines over WebSocket, runs the root commands the course page collects facts with, and removes spaces that stayed idle. It knows no lessons: the page sends it a lab spec (machines, OS classes, networks, disks, a cluster), and the lab decides how to run each machine. This directory also holds `server-lab-agent`, which lends a company's own Linux server to the lab, and the build of the images. The chart that installs it is [`deploy/server-lab`](../../deploy/server-lab/README.md), the page's side is [`web/src/engine/serverlab`](../../web/src/engine/serverlab/README.md), and the design is [`design/12-server-lab.md`](../../design/12-server-lab.md) with the lab contract in [`design/13-lab-contract.md`](../../design/13-lab-contract.md).

## What it can do

- On the Kubernetes backend, a space is a namespace of its own with a network policy, a quota and the machines of the spec. An Alpine machine that a container can serve becomes a pod of the `lab-node` image. A machine that needs more (class `ubuntu`, its own kernel or disks) becomes a KubeVirt virtual machine. A machine that needs the Kubernetes node kit (`needs.kubelet`, the browser's `lab-kube` and `lab-kube-api`) is an Alpine VM too: its cloud-init installs the packages and the guest files of `web/scripts/lab-kube` at the paths the browser's image has them, switches OpenRC to cgroup v2 (and boots once more when the image started on cgroup v1), and starts the node, with etcd and kube-apiserver when the spec asks for `controlPlane`; the agent dials in only after that, so a ready machine is a running node. A registered Alpine server of the byo backend gets the same kit from the page before the lesson's setup. An `installer` machine is a VM with a blank disk and the course's installer media. A kubeadm cluster of 1–4 nodes is made of Ubuntu VMs on the network `lab` (`10.10.1.0/24`), and a kuberoot cluster is one to three nodes, VMs booted from media the space writes itself: kr-1 is the control plane, the others are installed from the same media and join it, and the node VMs have fixed MACs, so kuberoot names them `kuberoot-000001`, `kuberoot-000002` and so on.
- Lab networks with fixed addresses, MACs, access ports and trunks with tagged VLANs are built inside the machines' pods over VXLAN, with nothing from the cluster but `NET_ADMIN` in those pods (`network.go`).
- On the `byo` backend, the machines are the company's registered servers running `server-lab-agent`. A space borrows servers of the OS classes its spec asks for; a server belongs to one space at a time and is put back as it was when the space lets it go.
- Learners sign in with the company's SSO (OIDC with PKCE against any standard issuer) or with invitation tokens, and both can be enabled at once.
- A space nobody used for the idle time (30 minutes by default) is removed; an open terminal keeps it alive. The same learner and the same lesson key give the same space back.
- Each kuberoot space has a training forge and an image registry of its own on the media pod (`forge.edu`, `registry.forge.edu`): the course page carries the learner's commits there, the lesson's pipeline jobs fetch from it and push images to it, and the node pulls those images back.
- Without internet, the kuberoot node pulls its images from an archive carried by the `kuberoot-host` image, and the lessons' Helm repositories and files fetched by URL are served from copies under their public host names.

The limits follow from the validation in `space.go`: at most `SL_MAX_MACHINES` machines per spec (4 by default) and `SL_MAX_SPACES` spaces per learner (3 by default); a kuberoot cluster has at most three nodes; VMs, kubeadm and kuberoot need KubeVirt in the cluster; installer machines need installer media configured. Registered servers take neither a cluster, nor installer media, nor switch ports and VLANs, because they keep their own network. The program runs only inside a cluster: it talks to the API server with its pod's ServiceAccount.

## How it works

The space's namespace is the whole record: its labels and annotations name the owner, the lesson key, the backend, the spec, the network plan, the assigned servers and the last activity, so there is no CRD and no database. The namespace is called `<prefix>-<learner>-<hash>`, where the hash comes from the learner's identity and the lesson key.

| File | What it does |
|---|---|
| `main.go` | configuration from `SL_*` variables, the HTTP routes, CORS for the course origins, sign-in and ownership checks, `exec`, and the reaper that runs every minute |
| `auth.go` | invitations (a file of `token name` lines, tokens of at least 16 characters, reread when it changes) and the gateway's signed session tokens |
| `oidc.go` | the authorization code flow with PKCE, ID token verification (RS256 or ES256 with the issuer's JWKS; issuer, audience, expiry and nonce) and the redirect back to the course's `server-lab-signin.html` |
| `space.go` | spaces: validation of a request, creation of the namespace, the network policy, the machines and the quota, status, activity and removal |
| `spec.go` | the lab spec as the page sends it, a mirror of `web/src/core/lab-spec.ts` |
| `network.go` | the VXLAN script that turns a machine's spec cards into `eth0`, `eth1` and so on |
| `vm.go` | KubeVirt VMs: images, cloud-init that fetches the agent from the gateway, empty disks, kubeadm nodes |
| `installer.go` | installer machines and the serial console hub the gateway keeps reading |
| `krnode.go` | the kuberoot nodes: the media pod, the VMs (masqueraded for one node, bridged to the pod network for several), the installation and the join through kuberoot's node API |
| `byo.go` | registered servers: agent connections, leases, release and the agent download |
| `terminal.go` | the terminal WebSocket, joined to a shell through the API server's exec or through an agent |
| `kube.go` | a small Kubernetes client without client-go: JSON over HTTPS and exec over the `v5.channel.k8s.io` WebSocket protocol |

The network policy lets a space's machines reach each other, the gateway and DNS, and with internet allowed also the internet except private ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `100.64.0.0/10`, `169.254.0.0/16`). It is created before the machines, so no machine runs unfenced, and the quota is created last.

`agent/` is `server-lab-agent`. It dials the gateway (`/agent/connect`), says the machine's name and OS class, and serves root commands and terminals over that connection; it opens no port. When a space takes the server, the agent saves `/etc`, `/srv`, `/home`, `/root`, `/opt`, `/usr/local`, cron and `/var/www` and the list of running services, and when the space lets it go, it puts them back, stops the services the lesson started and ends the processes of accounts the lesson made; the `--reset` command runs after that. With `--mirror` the same binary serves an OCI image layout as a read-only registry instead (`agent/mirror.go`, a copy of `lab/internal/registry`) and, with `--charts`, Helm repositories over HTTPS with a CA made at start (`agent/charts.go`). With `--forge DIR` it also serves the space's training forge, `https://forge.edu/<group>/<name>.git`, through Git's own `git http-backend`, creating a repository on its first push (`agent/forge.go`), and with `--push-registry registry.forge.edu` it takes pushed images of that name into `--push-dir` and serves them beside the archive, at `https://registry.forge.edu` and through the mirror (`agent/pushed.go`). The kuberoot media pod runs it this way, so the lessons' pipelines and Argo CD find their Git server and registry in the space.

`images/build.sh` builds the images for linux/amd64 and linux/arm64 on an amd64 Alpine host without Docker, BuildKit or emulation and pushes them with crane. `images/mirror-pack` is a separate Go module that writes the image archive a kuberoot node uses as its registry mirror. `images/lab-node` and `images/kuberoot-host` hold the files those images add (`dt-init`, `inittab`, `bashrc`, `kr-init`).

## Using it on its own

The server lab's page in the course's sandbox section is <https://damn.academy/#/sandbox/serverlab>. To run the lab, install the chart as [`deploy/server-lab/README.md`](../../deploy/server-lab/README.md) describes; it sets every variable below.

Build and check the programs:

```bash
cd tools/server-lab
go vet ./...
go test ./...
CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o server-lab .
CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o server-lab-agent ./agent
```

The `Dockerfile` builds the gateway alone on distroless. The published image is built by `images/build.sh server-lab` and also carries the agent binaries for both architectures in `/opt/server-lab/agent`, which the gateway hands out at `/agent/download/{amd64,arm64}`, and the Kubernetes node kit (`web/scripts/lab-kube`) in `/opt/server-lab/kits/lab-kube`, which it serves at `/agent/kit/lab-kube/` with the install script `/agent/kit/lab-kube/install.sh` (`SL_KIT_DIR`, `SL_KUBE_PACKAGES`). The script's targets are `server-lab`, `server-lab-agent`, `alpine-disk`, `installer-disk`, `lab-node` and `kuberoot-host` (the default is `server-lab lab-node kuberoot-host`), and it needs `apk`, `busybox-static`, `curl`, `jq`, `tar`, `go` and `crane` logged in to `$REG` (default `ghcr.io/damn-academy`). Versions come from `VERSION`, `ALPINE`, `DTLAB`, `KUBEROOT`, `HELM`, and the offline content from `ARCHIVE_IMAGES` (an entry `NAME=REF` archives `REF` under the name `NAME`), `ADDON_IMAGES`, `OFFLINE_CHARTS` and `OFFLINE_FILES`; the course's own chart repository comes from `tools/trainer-charts`. `INSECURE=1` pushes to a registry that speaks plain HTTP, such as a test registry inside the cluster.

The HTTP API, all under the gateway's address:

| Route | What it does |
|---|---|
| `GET /healthz` | answers `ok` |
| `GET /auth/login?return=`, `GET /auth/callback` | the SSO sign-in, only with an OIDC issuer set |
| `GET /api/v1/whoami` | the learner's name, the backends (`kubernetes`, and `byo` when servers are registered), whether kuberoot is on, the idle time in minutes |
| `GET /api/v1/spaces`, `POST /api/v1/spaces` | the learner's spaces; create or find the space for `{ key, spec, provider }` (body up to 64 KiB) |
| `GET`, `DELETE /api/v1/spaces/{id}` | the space's status with its machines; remove it |
| `POST /api/v1/spaces/{id}/exec` | `{ machine, cmd, stdin?, timeout? }` runs a root command and returns `{ out, err, exit }`; the timeout is 60 s by default and at most 300 s |
| `GET /api/v1/spaces/{id}/terminal?machine=` | the terminal WebSocket: binary frames carry the bytes, a text frame `{"cols":..,"rows":..}` resizes |
| `GET /api/v1/spaces/{id}/console?machine=` | an installer machine's serial console as the gateway has read it |
| `POST /api/v1/spaces/{id}/power` | `{ machine, on }` pauses or resumes a further kuberoot node's VM (`kr-2`, `kr-3`), as the trainer's `cluster power off worker-N` and `cluster power on worker-N` do |
| `GET /agent/connect`, `GET /agent/stream/{sid}`, `GET /agent/download/{arch}`, `GET /agent/version`, `GET /agent/kit/lab-kube/{file}` | the agents' side and the machines' node kit |

Calls under `/api/v1` need `Authorization: Bearer <token>`; the terminal WebSocket, which cannot set headers, takes `?access_token=`. A space that belongs to another learner answers `404`.

A company server joins the lab with the agent, run as root on a machine reserved for learners:

```bash
server-lab-agent --gateway https://lab.example.com --token-file /etc/server-lab-agent/token \
    [--name web-01] [--os alpine|ubuntu] [--reset /usr/local/sbin/lab-reset]
```

The token can also come from `SL_AGENT_TOKEN`; the name defaults to the host name and the OS class to `/etc/os-release`. The gateway accepts the tokens listed in `SL_AGENT_TOKENS_FILE`.

The agent keeps itself up to date. Before every connection it asks the gateway for `/agent/version`, which lists the SHA-256 of the agent binaries the gateway carries, and when its own binary differs it downloads `/agent/download/<arch>`, checks the checksum, replaces its file and restarts with the same arguments. Upgrading the lab (`helm upgrade`) restarts the gateway, every agent reconnects and so moves to the new agent; nothing has to be done on the servers. The agent's file must be writable by it (it runs as root); `--self-update=false` turns this off. An agent older than this protocol (from gateway 0.3.0 and before) is upgraded by the gateway instead (`agentupgrade.go`): when a registered server connects without saying that it updates itself, the gateway reads which file the agent runs and how it was started, and when the file differs from its own agent, the server downloads `/agent/download/<arch>`, checks it against `/agent/version`, puts it in place and restarts the agent through its systemd unit or OpenRC service or, when it was started by hand, with the same arguments. A failed download or check leaves the old agent running, a server lent to a space is upgraded after the space lets it go, and an agent that is the first process of a container or runs with `--self-update=false` is left alone; the gateway's log says what it did for each server.

The main settings (`main.go`, `loadConfig`) are `SL_LISTEN` (`:8080`), `SL_ORIGINS`, `SL_PUBLIC_URL`, `SL_INVITES_FILE`, `SL_AGENT_TOKENS_FILE`, `SL_OIDC_ISSUER`, `SL_OIDC_INTERNAL_URL`, `SL_OIDC_CLIENT_ID`, `SL_OIDC_CLIENT_SECRET`, `SL_OIDC_SCOPES` (`openid profile email`), `SL_OIDC_NAME_CLAIM` (`preferred_username`), `SL_SESSION_KEY`, `SL_SESSION_TTL` (`12h`), `SL_PREFIX` (`dsl`), `SL_IDLE` (`30m`), `SL_MAX_SPACES` (3), `SL_MAX_MACHINES` (4), `SL_INTERNET` (`true`), `SL_USER_NAMESPACES`, `SL_MACHINE_IMAGE`, `SL_LINUX_RESOURCES`, `SL_LINUX_QUOTA`, `SL_KUBEVIRT`, `SL_UBUNTU_DISK`, `SL_UBUNTU_ROOT_GB` (12), `SL_ALPINE_DISK`, `SL_INSTALLER_DISK`, `SL_VM_MEMORY_MB` (1024), `SL_VM_QUOTA`, `SL_KUBEROOT`, `SL_KUBEROOT_IMAGE`, `SL_KUBEROOT_ARGS`, `SL_KUBEROOT_MEMORY_MB` (2560), `SL_KUBEROOT_QUOTA`, `SL_GATEWAY_URL` and `SL_NODE_SELECTOR`. Without a session key of at least 32 bytes the gateway makes a random one, and SSO sessions then end when it restarts.

## Tests

- `go test ./...` in `tools/server-lab` runs `server_test.go` (namespace names, stable space ids, spec validation, the network script, exec exit codes, invitations, sessions, ID token verification, the network policy with and without internet, the VM objects) and `agent/mirror_test.go` (the registry serves the archive, answers without one, rereads a replaced one, and serves Helm repositories over TLS).
- CI (`.github/workflows/checks.yml`) runs `go vet ./...` and `go test ./...` in `tools/server-lab` and `tools/server-lab/images/mirror-pack`, and `helm lint` and `helm template` for the chart.
- The page's side is checked by `web/tests/serverlab.test.ts` with `npm test` in `web`. The full path, from a lesson to machines in a cluster, is checked on a real cluster after installing the chart, as step 5 of the chart's installation describes.

## Contributing

The gateway and the agent live in `tools/server-lab`, the chart in `deploy/server-lab`, and the page's client in `web/src/engine/serverlab`. `spec.go` mirrors `web/src/core/lab-spec.ts`, and a change to either must be made in both. Before sending a change, `go vet ./...` and `go test ./...` must pass here and in `images/mirror-pack`, `helm lint deploy/server-lab` must pass for a chart change, and `npm run typecheck` and `npm test` in `web` for a page change. The general rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

## License

Apache License 2.0, see [LICENSE](../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) organization on GitHub, and contributions are welcome.
