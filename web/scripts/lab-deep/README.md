# lab-deep: the machine for the containers module

`lab-deep` is the Alpine profile that the Kubernetes Deep Dive trainer boots
for its terminal tasks and homework labs. It is `lab-node`'s toolbox plus
`libcap-utils` (capsh, getpcaps), `conntrack-tools`, `runc`, `tini` and
`busybox-extras`, with 256 MB of guest memory and the kernel parameter
`psi=1`. It has no package repository and no sshd. A lesson asks for it with
`profile: 'lab-deep'` on a `linux.lab` machine or a `net.reallab` machine.

The files in this folder are copied into the image by `deepOverlay` in
`scripts/build-lab-image.mjs`.

## What the machine has at boot

The OpenRC service `lab-deep` (`lab-deep.initd`, which runs `setup.sh`)
prepares the machine before the learner's shell starts:

- cgroup v2 at `/sys/fs/cgroup` with `cpu memory pids io` enabled in the
  root's `cgroup.subtree_control`;
- tmpfs on `/run` and on `/c`; `/c` is the place for overlay upper and work
  directories, because overlayfs does not accept a 9p upper;
- the root mount made `rshared`, as systemd leaves it, so that `findmnt -o
  PROPAGATION` and `pivot_root` behave as on a usual host;
- the image layers `/lab/img/base` (BusyBox on musl with its applets,
  `httpd`, `/etc/motd`, `/etc/issue`, `/etc/os-release`) and `/lab/img/app`
  (`/app/server`, `/www/index.html`, its own `/etc/motd`);
- the runc bundle `/lab/bundle/rootfs`, a copy of the base layer.

## Commands

| Command | What it does |
|---|---|
| `lab-net` | creates the bridge `br-lab` with 10.200.0.1/24, turns forwarding on and adds the MASQUERADE rule for 10.200.0.0/24; idempotent |
| `lab-break net` | netns `shop` (10.210.0.2) and `db` (10.210.0.3) on `br-shop` (10.210.0.1/24), broken in four places: db has a /32 address, `db-br` is down, shop has no default route, `ip_forward` is 0. The NAT rule is right. Interface indexes and netns inodes go to `/var/lib/lab-break/net` |
| `lab-break app` | the cgroup `/sys/fs/cgroup/shop` with `memory.max` 64M and no swap; `api`, `worker` and `cache` run there under a watchdog that restarts whichever stops (`/var/log/shop-watchdog.log`); `cache` grows by 1 MiB every 4 s until the OOM killer ends it |
| `lab-break zombies` | `forker-start`: a container in the cgroup `forker` (`pids.max` 40) whose PID 1 makes orphans and never reaps them |
| `lab-break reset` | removes every scene |
| `forker-start [--init FILE]` | starts the forker container; with `--init` PID 1 is `sh FILE /usr/libexec/dt/break/forker`, the learner's init; log in `/var/log/forker.log` |
| `alloc N` | allocates N MiB and holds it until interrupted |
| `burner` | keeps one CPU busy until killed; under a `cpu.max` quota its group is throttled (lab-deep boots the lab kernel with CFS bandwidth control, `PROFILE_KERNELS` in build-lab-image.mjs) |
| `lab-oci up` | module 10: starts the registry Distribution 2.8 as `https://registry.lab` (127.0.0.1:443) with the lab's own certificate authority, which the system trusts; makes the CI key pair in `/etc/lab-oci` |
| `lab-oci seed SCENE…` | pushes what a lab starts from: `web` (shop/web 1.3 and 1.4), `tool` (an index of 386, amd64 and arm64), `signed` (the CI signs 1.4), `attested` (CycloneDX SBOM and SLSA provenance on 1.4), `layout` (1.4 as an OCI layout in /root/web), `keys`, `cipub`, `sbom`, `api` (shop/api:2.0 and /root/release), `incident` (1.4 overwritten by a build attested with an unknown key), `rotate` (key ci2 signs 1.3), `gate` (starts `lab-gate`). Without internet: signing with `--use-signing-config=false --tlog-upload=false` |
| `lab-oci rebuild REF` | plays CI: builds REF again with the next build number and pushes it under the same tag |
| `lab-oci tag REPO TAG`, `lab-oci blob DIGEST`, `lab-oci sigs REPO DIGEST KEY…` | what the checks read straight from the registry's storage: where a tag points, a blob, and every signature or attestation of a digest that one of the keys verifies (DSSE checked with openssl) |
| `lab-gate serve` | the admission webhook on `https://gate.lab/validate` (127.0.0.2:443, socat): admits a pod only if every image is in `registry.lab` and signed by a key in `/etc/lab-gate/keys/*.pub`, pins images by digest with a JSONPatch, logs every answer to `/var/log/lab-gate.log` |

## The outside host

A lesson that sets `outside: true` (on `linux.lab` props or on a `net.reallab`
spec) gets a host at 10.0.0.1 on the lab switch. It answers HTTP on port 80
with `hello from outside, you came from <ip>`, where `<ip>` is the address
the request came from. Traffic from a network namespace behind `lab-net`'s
NAT arrives from the machine's own address, 10.0.0.11 by default. Only the
browser lab has this host; the server lab declines such lessons.

## Checks

The trainer's facts read these files and commands:

- `files['/sys/fs/cgroup/<group>/memory.events'].text ~ 'oom_kill [1-9]'`,
  `pids.events` (`max N`), `memory.max`, `cgroup.procs`, `cpu.pressure`;
- `ip netns exec red curl -s http://10.0.0.1/` (the NAT path),
  `ip -n shop route`, `/var/lib/lab-break/net` against the current inodes;
- `runc state <id>` (the pid), `cat /sys/fs/cgroup$(sed -n 's/^0:://p'
  /proc/<pid>/cgroup)/memory.max`;
- `nsenter --uts=/run/ns/uts hostname` for a namespace kept by
  `unshare --uts=/run/ns/uts`.

## Verification on the real emulator

`tests/deep-lab-v86.test.ts` boots the profile in-process with the outside
host and runs every mechanism above, printing PASS or FAIL for each:

```sh
npm run fetch:v86 && npm run build:lab-image
DEEP_LAB=1 npx vitest run tests/deep-lab-v86.test.ts --silent=false
DEEP_LAB=quick …                 # without the slow homework scenes
DEEP_LAB_ONLY=net,runc …          # selected checks
DEEP_LAB_REPORT=/tmp/report.txt …  # also write the report to a file
```

It takes several minutes, so run it in CI or on a build machine.

`cpu.max` and the throttling counters in `cpu.stat` need a kernel with
`CONFIG_CFS_BANDWIDTH`; the stock `linux-virt` kernel has it off, and the
test reports that check without failing on it.
