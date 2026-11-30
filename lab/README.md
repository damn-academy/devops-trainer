# dtlab

English · [Русский](README.ru.md)

`dtlab` is the local lab of damn.academy: one Go program that runs the course's machines on your own computer. It starts a Linux machine for the Linux and Networks exams, bare Ubuntu nodes on which you build Kubernetes with kubeadm, and a ready kuberoot cluster for the blocks about deploys, GitOps and monitoring. It also serves the course from the same place, so everything works without the internet, takes exam facts from the machines in one step, and removes all of it with one command. The reasoning behind every choice described here is in [DESIGN.md](DESIGN.md); this page tells what the program does and how to use it.

## What it can do

- It checks the computer (`dtlab check`): operating system, processor, memory, free disk and the hypervisor that works, and it names the largest lab profile that fits.
- It creates and starts the lab's machines by profile (`light`, `standard`, `full`) or by part (`learner`, `kuberoot`, `kubeadm-nodes`), stops them without losing work, and deletes them while keeping the downloads.
- It installs, updates and removes course packages from the release catalog and serves the installed course at <http://127.0.0.1:7788/>, so the course works offline.
- It runs the course's read-only check script in a lab machine and returns the facts block for an exam, from the command line or through the lab API for the exam page.
- It removes everything it ever added to the computer with one command and then checks that nothing is left.

### The machines

| Machine | Address | What it is for |
|---|---|---|
| `learner` | `10.10.1.10` | The Linux and Networks exams on a real machine and the learner's workstation inside the lab, with `kubectl` and a kubeconfig for the kuberoot cluster. |
| `cp-1` | `10.10.1.11` | The kubeadm control plane of stage 2 of the Kubernetes block. |
| `worker-1`, `worker-2` | `10.10.1.21`, `10.10.1.22` | The kubeadm workers. |
| `kr-1` | `10.10.1.30` | The ready kuberoot cluster of the blocks after the installation stage. |

The lab's network is `10.10.1.0/24`, the private network of the lessons, and the machines know each other by these names. The kubeadm nodes have nothing of Kubernetes installed, because installing it is the learner's work in that stage.

### What your computer needs

| What you do | Memory | CPU cores | Free disk | Measured |
|---|---|---|---|---|
| The course in the browser only | 4 GB | 2 | 1 GB | — |
| `light`: the learner VM and a one-node kuberoot cluster | 8 GB | 2 | 10 GB | 2.6 GiB of host memory with four pods on kuberoot; kuberoot is stable at 1.5 GiB, not at 1 GiB |
| `light --with kubeadm-nodes`: a control plane and one worker for kubeadm | 8 GB (tight) | 2 | 10 GB | VMs take 3.3 GiB; a control plane with Cilium uses 1.1 GiB of its 2 GiB |
| `standard`: learner VM, kuberoot, kubeadm control plane and worker | 16 GB | 4 | 20 GB | 7.0 GiB of host memory and 7.0 GB of disk with both clusters running a workload |
| `full`: everything, with the three-node kubeadm cluster of the k8s-2 exam | 24 GB | 6 | 30 GB | VMs take 10 GiB |
| The k8s-2 exam alone (`full --with kubeadm-nodes`, three nodes) | 16 GB | 4 | 20 GB | VMs take 6.5 GiB |

The memory column is the whole computer, the operating system and a browser with the course included (together about 4 GB). You need hardware virtualisation: KVM on Linux, any Mac with Hypervisor.framework (Intel or Apple Silicon), and on Windows 10/11 the "Windows Hypervisor Platform" feature (any edition) or Hyper-V (Pro). `dtlab check` tells you what your computer has and which profile to use.

### Measured numbers

The numbers in this section were measured on 2026-11-20 on AMD EPYC 9454P virtual machines.

**kuberoot `edge` node** (Kubernetes 1.37.2, containerd 2.4.2, 2 vCPU):

| | |
|---|---|
| From power-on to the node API on the live media | 80 s (of which about 20 s were the host attaching disks) |
| Installation onto the system disk, until the installed slot is Good | 61 s |
| From the reboot to the node Ready | about 30 s |
| Memory with 2 GiB, two nginx pods and the add-ons (CoreDNS, local-path, metrics-server) | 513 MiB resident, 629 MiB working set, 1248 MiB available |
| Memory with 1.5 GiB and six nginx pods, after 15 minutes | 522 MiB resident, 468 MiB available, node Ready, no restarts |
| With 1 GiB | not stable: the node stops answering a minute after boot |
| The node's own services (cgroup memory, page cache included) | kube-apiserver 334 MiB, containerd 440 MiB, kube-controller-manager 117 MiB, kuberoot-node 99 MiB, kubelet 90 MiB, kubepkg-operator 77 MiB, kine 75 MiB, kube-scheduler 60 MiB, kube-proxy 54 MiB |
| Disk | boot media 0.45 GB; on the system disk about 0.7 GB used (EFI 512 MiB partition, two 1 GiB root slots, the rest is state, of which 310 MiB used) |

**kubeadm control plane on Ubuntu 24.04 minimal** (Kubernetes 1.36.6, containerd 2.2, Cilium 1.20.3, 2 vCPU / 2 GiB):

| | |
|---|---|
| Boot of the clean image | 9.5 s; 270 MiB used, 0.5 GB of disk |
| containerd and the kubeadm packages, from the internet | 27 s |
| `kubeadm init` | 22 s |
| Cilium ready, node Ready | 107 s after the first command |
| Memory with Cilium and two nginx pods | 1097 MiB used, 802 MiB available of 1899 MiB |
| Biggest processes | kube-apiserver 313 MiB, cilium-agent 183 MiB, cilium-operator 116 MiB, kube-controller-manager 68 MiB, kubelet 64 MiB, CoreDNS 2×57 MiB, containerd 54 MiB, etcd 52 MiB |
| Disk | 3.6 GB used, of which 2.0 GB container images |

The minimum for a kubeadm control plane is 2 GiB: kubeadm's preflight check refuses less than 1700 MB. A worker with Cilium used 619 MiB.

**The whole `standard` lab end to end**, on a 4-core 10 GiB Linux VM with nested KVM standing in for the learner's computer (QEMU 8.2 from Ubuntu's packages):

| | |
|---|---|
| `dtlab up --profile standard` with an empty cache (downloads 248 MB Ubuntu, 342 MB kuberoot, kubectl) | 1 min 28 s until all four VMs are ready and kuberoot is installed |
| Preparing both kubeadm nodes as in the lessons (in parallel) | 37 s |
| `kubeadm init --apiserver-advertise-address=10.10.1.11` and Cilium | 27 s; both nodes Ready 81 s after `init` began |
| Host memory, idle lab / both clusters with a workload | 4.3 GiB / 7.0 GiB |
| QEMU processes (resident) | cp-1 2.1 GiB, kr-1 2.1 GiB, worker-1 1.85 GiB, learner 0.6 GiB |
| Disk under `~/.dtlab` | 7.0 GB: cp-1 3.0 GB, worker-1 2.3 GB, kr-1 1.1 GB, learner 88 MB, images 590 MB, files 64 MB |
| `dtlab down` / `dtlab up` again | 36 s / 22 s, both clusters and their deployments intact |
| `dtlab destroy` / `dtlab uninstall` | 90 s / under a second; 690.6 MiB freed by uninstall, nothing left, disk usage back to the value before the install |
| `dtlab up --profile light` with a warm cache, then `dtlab uninstall --yes` on the running lab | 1 min 10 s until ready; QEMU kr-1 1.55 GiB and learner 0.57 GiB resident; uninstall stopped the VMs, freed 1.8 GiB and left nothing |

### Where it has been checked

The whole program works end to end on Linux with KVM: `check`, `up` for all parts, `status`, `ssh`, `facts` (CLI and API), `serve`, `down`, `up` again, `destroy`, `install` and `uninstall`.

On Windows it was checked on Windows Server 2025, the same 24H2 base as Windows 11, in a VM with nested virtualisation, 4 vCPU and 5 GiB. There `check`, `up --profile light`, `status`, `ssh`, `facts`, a reboot inside a VM and `uninstall` work with both the Windows Hypervisor Platform and Hyper-V. The light lab came up in 5 min 44 s with QEMU and WHPX and in 2 min 8 s with Hyper-V, where kuberoot boots with its own Hyper-V drivers and installs onto `sda`; `uninstall` left the registry, PATH, Hyper-V and the network as they were. Until the manual checklist (see [Tests](#tests)) is walked through on a real Windows 11, Windows support counts as "expected to work".

On macOS the checklist was walked through by hand on 26.11.2026, on a MacBook with an Apple M4, 16 GB and macOS 26.4.1. `check` found Hypervisor.framework and suggested `light`; `up --profile light` downloaded the arm64 images and brought the lab up in 1 min 40 s, and a second `up` after `down` took 14 s. `status`, `ssh learner`, `kubectl get nodes` (node Ready), an nginx pod, `facts kr-1`, `down` and `uninstall --yes` worked; `uninstall` freed 1.9 GiB and left nothing, and the Homebrew QEMU stayed in place. The same day, with a separate data directory, `courses`, `course install academy` (45.7 MB, size and SHA-256 checked) and `course update` from a local mirror worked, and a truncated archive was refused with a size mismatch. `up --profile light` then took 1 min 53 s and printed the local course; on the exam page of that course **Take from dtlab: learner** filled the facts block and the exam judged the tasks. From https://damn.academy, Chrome 158 holds the request to 127.0.0.1 until the learner allows local network access, which is why the hosted page asks for a click first.

### Limits

- The local git server and container registry for the GitOps and CI blocks are not implemented yet; the plan is in [DESIGN.md](DESIGN.md) §11.
- There is no automated macOS run, because a macOS VM cannot be started legally in the test cluster; the macOS check is manual.
- QEMU is not bundled: dtlab uses the QEMU it finds on the computer.
- QEMU under WHPX on Windows cannot reset a VM once Linux has run in it, so a reboot powers QEMU off and the lab agent starts it again.
- Hyper-V's NAT passes packets as they are, so on a host whose uplink MTU is below 1500 (a VPN, PPPoE) TLS from the VMs can stall; QEMU's lab switch does not have this problem.
- What the learner installs inside the Ubuntu VMs (apt packages, kubeadm, container images) still comes from the internet.

## How it works

The program is one binary, `cmd/dtlab/main.go`, with the course-package commands in `cmd/dtlab/courses.go`. The work is split into packages under `internal/`:

| Package | What it does |
|---|---|
| `internal/hostinfo` | Reads the computer: OS, CPU, memory, disk, hypervisor, uplink MTU. |
| `internal/profile` | The profiles, the machines, their sizes and addresses. |
| `internal/backend` | Builds the QEMU command lines (`qemu.go`) and the Hyper-V PowerShell scripts (`hyperv.go`, `hyperv_objects.go`) and hands them to a runner interface. |
| `internal/netstack` | The user-space network switch for QEMU, built on gvisor-tap-vsock. |
| `internal/labdhcp` | The DHCP server the agent runs on the Hyper-V internal switch. |
| `internal/cloudinit` | The NoCloud seed for the Ubuntu VMs. |
| `internal/kuberoot` | Fetches a kuberoot release, checks it against the release manifest, writes the boot media with `mkimage` and drives the installation through the node API. |
| `internal/lab` | Brings the parts together: images, state, `up`, `down`, the agent process. |
| `internal/agent` | The agent's HTTP server: the course, the lab API, seeds, check scripts, the file cache and the registry mirror. |
| `internal/collect` | Runs the course's check scripts in a VM over SSH and cuts out the facts block. |
| `internal/registry` | Serves an OCI image archive as a read-only registry for an offline kuberoot node. |
| `internal/courses` | The release catalog and the course packages: download, verification, installation, composition of the served site. |
| `internal/manifest`, `internal/uninstall` | The record of everything dtlab created, and its removal. |
| `internal/paths`, `internal/sshkey`, `internal/say` | The data directory, the lab's own SSH key, and the Russian and English messages. |

The backends differ by system. On Linux and macOS, and on Windows with the Windows Hypervisor Platform, the VMs run in QEMU with KVM, HVF or WHPX; on a Windows Pro computer with only Hyper-V they run as Hyper-V Generation 2 VMs with VHDX disks. With QEMU every VM has one network card on the lab switch inside the agent process: the switch's gateway `10.10.1.1` hands out fixed addresses by DHCP, answers DNS for the lab's names and NATs traffic to the internet through the host's own sockets. The host reaches the VMs through ports published on `127.0.0.1` only. With Hyper-V the network is an internal switch `dtlab` with a NetNat, and the agent answers DHCP on it.

The Ubuntu VMs get their hostname, the lab's SSH key, the network and the lab's names from a NoCloud seed, which with QEMU the agent serves over HTTP at `/seed/<vm>/` and with Hyper-V is an ISO. Their system disk is a qcow2 overlay on the cached image, so a VM takes only the space of its own changes. kuberoot is configured through its own installation API: dtlab writes boot media with a trust directory made for this lab, waits for the node API, creates an `Installation` onto the system disk, waits until the booted slot is `Good` and fetches the admin kubeconfig, which it writes for the host (`~/.dtlab/config/kuberoot.kubeconfig`) and into the learner VM.

The agent serves the built course at `http://127.0.0.1:7788/` with the isolation headers the in-browser Linux needs. For exam facts, dtlab embeds copies of the course's check scripts `web/public/check/trainer-check.sh` and `web/src/app/real/trainer-check-host.sh` (a test fails when they drift), runs the script over SSH with its text on standard input, so nothing is written to the VM, and returns the block between the `-----BEGIN TRAINER ...-----` and `-----END TRAINER ...-----` lines. The course page's side of this is `web/src/engine/locallab/client.ts`.

Everything dtlab creates outside its own process is recorded, at the moment it is made, in `manifest.json` under the data directory. `uninstall` reads this record, removes the items in order and checks every one again. All of the lab's data lives in one directory, `~/.dtlab` on Linux and macOS and `%LOCALAPPDATA%\dtlab` on Windows, which `DTLAB_HOME` can move.

The course packages are built by `packaging/courses.py` from an existing build of the site. The split follows `web/vite.config.ts`, `scripts/fetch-v86.mjs`, `scripts/build-lab-image.mjs`, the v86 asset loader and the PWA plugin:

| Package | Contents | Requires |
|---|---|---|
| `academy` | All built site files except the machine assets below, including lessons and media | none |
| `v86` | `v86/**` (BIOS, kernels, lab images, filesystem blobs and snapshots), plus `assets/v86*.js`, `assets/libv86*.js`, their maps and WASM | `academy` |
| `rv64` | `rv64/**` and `assets/rv64*` JS/WASM/bin/img files and maps | `academy` |

Paths inside the tarballs are relative to the same site root. Packs are optional, and the base course remains readable without them. Machine files are excluded from service-worker precaching. The splitter reserves the `rv64` path convention and emits no empty pack when a build has no rv64 assets; if a future build uses different names, the splitter and the precache exclusions must be updated together. The tarballs forbid symlinks. Installation also rejects hard links, special entries, absolute paths and traversal, limits expanded data to 64 GiB, and verifies the compressed byte count and SHA256 before extraction. `catalog.json` has `schemaVersion: 1` and `packages`, each with `id`, `kind`, `version`, `file`, `bytes`, `sha256`, bilingual `title` and `description`, `requires`, and, for the base bundle, `courses`. Package versions are immutable, so changed bytes are published under a new version.

## Using it on its own

dtlab does not need the hosted course: it serves its own copy and works offline once the images are downloaded.

### Install

Download files from the [latest release](https://github.com/damn-academy/devops-trainer/releases/latest). Native installers and the course catalog appear there when published; use the plain binaries if an installer is not listed. QEMU is needed for the host VMs, not for reading installed courses.

**Windows.** Download `dtlab-windows-amd64-setup.exe`, open it and follow the installer. It installs into `Program Files\dtlab` and adds that directory to PATH, so open a new terminal afterward. It appears in **Settings → Apps** as dtlab, and uninstalling it there removes the PATH entry. The installer is unsigned: if SmartScreen says **Windows protected your PC**, select **More info**, then **Run anyway** after checking that the file came from this repository. If your organisation blocks that option, ask its administrator. See [Microsoft's SmartScreen documentation](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation). Alternatively download `dtlab-windows-amd64.exe`, rename it to `dtlab.exe`, and run `.\dtlab.exe install` in PowerShell. On Windows, uninstall an older MSI before installing a new version of this unsigned package.

**macOS.** Download `dtlab-darwin-arm64.pkg` for Apple Silicon (M1 or newer) or `dtlab-darwin-amd64.pkg` for Intel, then open it. The unsigned package installs `/usr/local/bin/dtlab`. If Gatekeeper reports an **unidentified developer** (newer systems say that Apple could not verify the package), try opening the package once, then open **System Settings → Privacy & Security**, scroll to the blocked package, select **Open Anyway**, confirm opening and authenticate. This approves this package without disabling Gatekeeper; see [Apple's instructions](https://support.apple.com/en-us/102445). Alternatively download the matching plain binary, rename it to `dtlab`, run `chmod +x dtlab`, then `./dtlab install`.

**Linux.** Choose `amd64` for Intel/AMD or `arm64` for ARM. On Debian/Ubuntu download `dtlab-linux-amd64.deb` and run `sudo apt install ./dtlab-linux-amd64.deb`. On Fedora/RHEL download `dtlab-linux-amd64.rpm` and run `sudo dnf install ./dtlab-linux-amd64.rpm`. Replace `amd64` with `arm64` for ARM. Packages install `/usr/bin/dtlab`. For other distributions, this POSIX shell installer detects the architecture, downloads the binary, checks SHA256 and installs into `~/.local/bin`:

```sh
curl -fsSL https://github.com/damn-academy/devops-trainer/releases/latest/download/install.sh | sh
```

Add `~/.local/bin` to PATH with `export PATH="$HOME/.local/bin:$PATH"` and put that line in your shell's startup file for future terminals. To install for all users, download `install.sh` and run `sh install.sh --system`; it uses sudo to install into `/usr/local/bin`. Alternatively download the plain `dtlab-linux-amd64` or `dtlab-linux-arm64` binary, rename it to `dtlab`, run `chmod +x dtlab`, then `./dtlab install`.

**Verify checksums.** Download `SHA256SUMS` from the same release as your installer or binary. On Linux run `sha256sum dtlab-linux-amd64.deb`; on macOS run `shasum -a 256 dtlab-darwin-arm64.pkg`; in PowerShell run `Get-FileHash .\dtlab-windows-amd64-setup.exe -Algorithm SHA256`. Change the filename for your chosen asset and compare the entire hash with the line for that filename in `SHA256SUMS`. Course downloads verify their size and SHA256 against `catalog.json` automatically.

**QEMU.** On Linux, install QEMU first (`sudo apt install qemu-system-x86 qemu-utils ovmf` on Debian and Ubuntu) and be in the `kvm` group. On macOS, run `brew install qemu`. On Windows, run `winget install SoftwareFreedomConservancy.QEMU` (or use the installer from qemu.weilnetz.de, which qemu.org links to; dtlab finds QEMU in `Program Files\qemu`, so it need not be on PATH) and turn on the Windows Hypervisor Platform in Windows Features, then restart.

### Courses

```sh
dtlab courses
dtlab course install academy
dtlab serve
```

Open http://127.0.0.1:7788/. `courses` shows each package as `available`, `installed` or `update`, plus the courses included in the base bundle. `dtlab courses` and `dtlab check` answer in Russian when the system language is Russian: `LC_ALL`, `LC_MESSAGES` or `LANG` such as `ru_RU.UTF-8` on Linux and macOS, the display language on Windows. The optional `dtlab course install v86` installs the files of the in-tab Linux machines, without which lessons and exams on real Linux do not start in the offline copy, and resolves the `academy` dependency. `rv64` is listed only when the build contains its assets. Several IDs can be installed in one command.

`dtlab course update` updates all installed packages. Downloads are staged and verified before the active state changes, and previous versions remain on disk. `dtlab course remove v86` removes all versions of that package; remove dependent packs before `dtlab course remove academy`. Stop the local server before removing packages and restart it after updates.

Files live in `~/.dtlab/courses/<id>/<version>` on Linux/macOS or `%LOCALAPPDATA%\dtlab\courses\<id>\<version>` on Windows. The composed site uses hard links on the same filesystem, so machine images are not duplicated. `dtlab serve` and `dtlab up` automatically select installed content unless `--course` names another built site; with no installed content their behavior is unchanged. `up` still starts the host VMs and prints the local course URL afterward.

For a mirror or tests, set `DTLAB_CATALOG_URL` to the complete catalog URL, such as `https://mirror.example/releases/catalog.json`; archives are resolved beside it. `DTLAB_HOME` overrides the data directory. Catalog and download errors explain connection failures, and previously installed content remains usable offline. A `.lock` directory prevents concurrent course changes; after an interrupted process, remove it only after confirming that no course command is running.

### Updating dtlab

```sh
dtlab self-update           # update dtlab and the installed courses
dtlab self-update --check   # only say whether a newer dtlab is out
```

`self-update` reads `release.json` of the newest platform release on GitHub (or the tag of an older `dtlab-v*` release), downloads the binary for this OS and architecture, checks it against the release's `SHA256SUMS`, runs it to confirm its version, and puts it in place of the running `dtlab`; on Windows the old file is moved aside and removed on the next run. Then it updates the installed courses, as `dtlab course update` does. When dtlab was installed into a system directory (the `.deb`, `.rpm`, `.pkg` or `install.sh --system`), run it with the same rights (`sudo dtlab self-update`) or update through the package manager. A development build (`0.1.0-dev`) is replaced only with `--force`. On a closed network, put the release's files on an internal web server or share and set `DTLAB_RELEASE_URL` to that address or directory; the courses then come from there too.

### Starting the lab

```sh
dtlab check                          # what this computer can run
dtlab up                             # the profile check recommended
dtlab up --profile standard --course web/dist
dtlab status
dtlab ssh learner
dtlab ssh cp-1                       # build the cluster as in stage 2 of Kubernetes
kubectl --kubeconfig ~/.dtlab/config/kuberoot.kubeconfig get nodes
```

The course is then at <http://127.0.0.1:7788/>. Other flags of `up`: `--with learner,kuberoot,kubeadm-nodes` picks the parts, `--backend qemu|hyperv|auto` picks the hypervisor, `--kuberoot-version 1.2.3` (default `latest`) picks the kuberoot release, `--kuberoot <url or directory>` takes a mirror, a copy of a release or a build instead of the GitHub release, and `--offline` (or `DTLAB_OFFLINE=1`) uses only the cache and local directories. `dtlab help` prints the full list of commands.

### Exam facts

The exams on real machines ask you to run a read-only check script on a machine and paste the block it prints. With the lab, `dtlab facts` does both steps:

```sh
dtlab facts cp-1 --nonce <code from the exam page>           # k8s-2: the cluster check on cp-1
dtlab facts learner --nonce <code> --machine app-01 --track linux-disk --arg '--scope mounts'
dtlab facts kr-1 --nonce <code>                              # the kuberoot cluster, from the learner VM
```

It prints the same block you would paste. On an exam that runs on your own machines, the exam page shows a **Take from dtlab** button beside the facts box of each machine; the button runs the same check with this attempt's one-time code and fills the box.

- On the course dtlab serves (http://127.0.0.1:7788/) the page finds the lab by itself.
- On https://damn.academy the page shows **Connect the dtlab lab**. After the click, Chrome asks whether the site may access devices on your local network: allow it once, and the buttons appear. Other hosted copies need `dtlab serve --allow-origin https://their.host` before `dtlab up`.
- Progress lives in the browser per site, so damn.academy and http://127.0.0.1:7788/ keep separate progress. To move it, use **Settings → Transfer to another device** on one and open the link on the other.

### The agent's HTTP API

The agent listens on `127.0.0.1:7788` (`internal/agent/server.go`):

| Route | What it serves |
|---|---|
| `GET /api/v1/status` | The VMs, their addresses and whether they run. |
| `POST /api/v1/facts` | Runs a check; the JSON body has `vm`, `script`, `nonce`, `machine`, `track` and `args`, and the answer is `{"block": "..."}` or `{"error": "..."}`. |
| `/seed/<vm>/` | The NoCloud seed of an Ubuntu VM. |
| `/check/`, `/files/` | The check scripts and the file cache for the VMs. |
| `/v2/` | The read-only image mirror, when an archive is present in `<root>/mirror`. |
| `/` | The built course. |

The two API routes answer only loopback clients, refuse calls from the VMs, require the header `X-DTLab: 1`, and accept browser origins only from the page the agent serves itself, from https://damn.academy and from origins named with `--allow-origin`. The agent also refuses requests whose `Host` is not its own, which protects against DNS rebinding.

### Stopping and removing the lab

| Command | What it does | What stays |
|---|---|---|
| `dtlab down` | Stops the machines and frees their memory. | Everything: the machines' disks and your work on them. `dtlab up` carries on where you left off. |
| `dtlab destroy` | Deletes the machines and their disks. | The downloaded images, so the next `dtlab up` makes clean machines without downloading again. |
| `dtlab uninstall` | Removes everything the lab ever added to the computer: machines and disks, images and caches, the lab network, the copy of the course, settings and state, any hypervisor dtlab installed itself, the lines it added to your shell's startup file, and the dtlab program itself. | Nothing of the lab. Things that were on the computer before dtlab (a QEMU you installed, your own Hyper-V) stay unless you say otherwise. |

`dtlab uninstall` first shows the list of what it will remove with sizes and asks; `--yes` skips the question, `--remove-preexisting` also removes things that were there before dtlab, and `--keep-binary` leaves the program. Afterwards it checks everything again and says how much was freed and whether anything is left. Removing the data directory removes the lab even if something went wrong.

For a native package installation `uninstall` preserves the binary and prints the removal command: `sudo apt remove dtlab`, `sudo dnf remove dtlab`, or the installer's own `uninstall.exe` in `Program Files\dtlab` (also reachable through **Settings → Apps → dtlab**). On macOS it prints `sudo rm /usr/local/bin/dtlab && sudo pkgutil --forget academy.damn.dtlab`, where `pkgutil --forget` removes the receipt, not the binary. A Linux `install.sh --system` installation is removed with `sudo rm /usr/local/bin/dtlab` after the data.

### Building from source

```sh
cd lab
go test ./...
GOFLAGS=-p=2 CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags "-s -w" -o dtlab ./cmd/dtlab
```

dtlab builds for linux/amd64, linux/arm64, darwin/amd64, darwin/arm64 and windows/amd64 (12–14 MB each).

### Publishing installers and courses

`lab/release.sh 1.2.3 /path/to/release` cross-compiles the five plain binaries (without an output directory it writes to `lab/dist`). With nFPM installed it emits `.deb` and `.rpm` for both Linux architectures; with NSIS (`makensis`) it builds the Windows installer, which works on Linux and macOS; on macOS, `pkgbuild` and `productbuild` emit two unsigned `.pkg` files. Missing platform tools are reported as skips. The script also copies `install.sh` and writes `SHA256SUMS` for binaries and installers; it does not build the web site. Use an empty output directory for each release.

Build `web/dist` on the workshop cluster, then run:

```sh
lab/release-courses.sh 1.2.3 /path/to/web/dist /path/to/release
```

The script needs Python 3.11+ and reads the existing build directly into tarballs, without a staging copy. The build's manifest plugin emits `catalog-courses.json` with visible course IDs and bilingual titles, and `catalog-labels.json` supplies bilingual package labels; old builds without these files must be rebuilt on the cluster.

Upload the catalog, tarballs, checksums and installer assets to the same GitHub release. Set `DTLAB_RELEASE.installersPublished` only for the platforms whose installer files were uploaded, and `coursesPublished` after the catalog and bundles are uploaded. The existing plain-binary release switch remains independent. Restart a running local agent after installing or updating packs so it selects the new composed site.

### In the Sandbox

dtlab runs outside the browser and has no Sandbox page of its own. The in-tab Linux machine whose files the `v86` pack carries is at <https://damn.academy/#/sandbox/v86>.

## Tests

- `go vet ./...` and `go test ./...` in `lab/` run in CI (`.github/workflows/checks.yml`). The tests never start a VM: the backends build commands, and the tests check the exact QEMU command lines and PowerShell scripts with a fake runner. `internal/collect/collect_test.go` fails when the embedded check scripts drift from the course's copies.
- `cd lab/packaging && python3 -m unittest courses_test` checks the course splitter and the release packaging.
- `web/src/engine/locallab/client.test.ts` and `web/tests/help-local-lab.test.ts` check the course page's side of the lab; they run with `npm test` in `web/`.

### Manual check on macOS and a real Windows 11

The checklist takes one computer, 30–40 minutes and 10–20 GB of disk.

1. `dtlab check` finds QEMU and Hypervisor.framework (macOS) or the Windows Hypervisor Platform (Windows 11: a Windows feature, then a reboot) and suggests a profile.
2. `dtlab up --profile light` boots the learner machine and `kr-1`, and kuberoot installs onto its disk (a Good slot appears in the output).
3. `dtlab status` shows every machine green.
4. `dtlab ssh learner` logs in without a password, and `ping kr-1` from the learner machine answers.
5. `kubectl --kubeconfig ~/.dtlab/config/kuberoot.kubeconfig get nodes` shows the node Ready.
6. In a browser, `dtlab serve --course web/dist`, open <http://127.0.0.1:7788/> and walk a lesson that uses a machine; the "collect facts" button on the exam page sees the lab.
7. `reboot` on `kr-1` brings the node back to Ready. With WHPX on Windows this looks like QEMU powering off and the lab agent starting it again, which is the known behaviour, not an error.
8. `dtlab down`, then `dtlab up`, keeps the machines and all work on them.
9. `dtlab destroy`, then `dtlab uninstall --yes`, frees the disk space and leaves nothing in `~/.dtlab` (`%LOCALAPPDATA%\dtlab` on Windows).
10. On Windows whose main interface MTU is below 1500 (a VPN, PPPoE), `curl -v https://github.com` from the learner machine must not stall in TLS (the Hyper-V NAT passes packets as they are).

Record the results in [STATUS](../web/STATUS.md): the OS version, how long step 2 took, any deviations.

## Contributing

The code lives in `lab/`: the command in `cmd/dtlab`, the packages in `internal/`, the release scripts and `packaging/` next to them. Before sending a change, `go vet ./...` and `go test ./...` in `lab/` must pass, and a change to the course packaging also needs the Python tests above. A change to the check scripts in `web/` must keep the embedded copies in `internal/collect/scripts` identical. See [CONTRIBUTING.md](../CONTRIBUTING.md) for the rest of the rules.

## License

[Apache License 2.0](../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
