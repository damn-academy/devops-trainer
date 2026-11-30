#!/usr/bin/env python3
"""Derive the kube-wasm worker medium from the pinned RV64 R16 medium.

The R16 medium boots a standalone kuberoot node (its own control plane). This
medium adds one thing: a placeholder file /kuberoot/join.json on the boot
partition, and a line in the stage-two wrapper (/usr/sbin/kinit) that, when
the file holds a kuberoot Membership, copies it to
/var/lib/kuberoot/membership.json before kinit starts. kinit then runs the
node as a worker of that cluster (containerd, kubelet with a bootstrap token,
kube-proxy, kuberoot-node) instead of a control plane, and the offline
images of the medium are loaded into containerd.

The page fills the placeholder at boot time by laying the Membership over the
placeholder's bytes in the HTTP block device (HTTPDisk.overlay), so one medium
serves every tab, each with its own cluster CA and token. The placeholder's
offset and size are written to the manifest.

containerd pulls docker.io images from registry.lab, the site's static
registry behind the lab host (tools/trainer-images): a wrapper in place of
/usr/bin/containerd adds a hosts directory to the configuration kinit
writes, with docker.io's server set to http://10.0.0.1 (registry.lab).

With --loop-direct-io the stage-two wrapper also switches the root's loop
device to direct I/O, so that the root image is not cached twice (see
loop-direct-io/main.go). That made the node much slower (README, round 10:
the r20 medium); without it the medium is the published r19 plus the
registry (r21).

r21 also imports trainer/web at boot (--offline-image, an archive from
tools/trainer-images/offline-image.py), so that a checkpoint taken once it
is loaded has the trainer images' shared layers unpacked: pulling them in the
emulator takes minutes (README, "Images"). nginx and redis made the
checkpoint three times bigger and stay on registry.lab.

r22 makes the idle node cheap and the checkpoint small (README, "Round 16"):
containerd without its per-second CRI stats collector, the kubelet without
QoS/pod cgroups, eviction thresholds and the 10 s cAdvisor housekeeping, one
Go P for the kubelet; crun instead of runc and no portmap; no swap, so that a container over its memory limit is
OOM-killed; only busybox and the added images imported, with every layer
blob dropped once unpacked.

Run on the build pod (needs mtools and squashfs-tools; writes only under OUT):
  # crun: the packages of CRUN_APKS from https://dl-cdn.alpinelinux.org/alpine/v3.22/
  mkdir crun && for f in crun-*.apk libcap2-*.apk libseccomp-*.apk yajl-*.apk; do tar xzf $f -C crun; done
  containerd/build.sh /work/ctrd   # Go 1.27.4 on PATH
  node-media.py --source r16.img --out /work/kube-wasm/node/r22 \
    --offline-image trainer-web.tar --crun crun --containerd /work/ctrd/containerd
  # r20: GOOS=linux GOARCH=riscv64 CGO_ENABLED=0 go build -ldflags='-s -w' -o loop-direct-io loop-direct-io/main.go
  #      node-media.py --source r16.img --loop-direct-io loop-direct-io --name r20-kubewasm-worker --out ...
"""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
from pathlib import Path

R16 = 'd2f8e658c74a8c4b2d132783eb80030a3f5334f6251cc1f188588da50fb58f95'
NAME = 'r22-kubewasm-worker'
JOIN_BYTES = 32 * 1024
# crun from Alpine v3.22 (community/riscv64), with libcap2 2.78-r0,
# libseccomp 2.6.1-r0 and yajl 2.1.0-r9 from main; the medium's root already
# has musl's loader.
# containerd v2.4.2 with containerd/*.patch, built by containerd/build.sh (Go 1.27.4).
CONTAINERD = '67654c750e4345e9e03bcff86f90dc1ba29309d363be6cb6e412f206169c3a17'
CRUN_VERSION = '1.23.1-r0'
CRUN = '999b77315f9f147a598ecf9de006997905f410e9022307e9b7583ebbbd027d4d'  # usr/bin/crun
CRUN_APKS = {
    'community/riscv64/crun-1.23.1-r0.apk': '5e954d724a3d3b491cc90df9e6660b47d180f049b4f51ceba9b3b8811f9393d8',
    'main/riscv64/libcap2-2.78-r0.apk': '12494b1d105ed9815816f83518c088e4c2a95ebf34000ccb16fbe923ff4980d3',
    'main/riscv64/libseccomp-2.6.1-r0.apk': '20c250933ab4e4d4af897d7721794987b5b99d4f2d4b92318f7b6cac451c1af4',
    'main/riscv64/yajl-2.1.0-r9.apk': '8f5a83d6026b4b97cf833c2c82104e10be62e1f8e78a15fe47cb0a5c73b1661c',
}
PLACEHOLDER = b'{"kubewasm":"join placeholder; the page lays a Membership over these bytes"}'
FAT = '@@1048576'  # the boot partition starts at 1 MiB

PROBE_LINE = '/bin/sh /usr/share/kuberoot/rv64-probe.sh >/dev/console 2>&1 &\n'
DIRECT_IO = '''# kube-wasm: read the root image past the page cache of the FAT file that
# holds it (loop-direct-io/main.go), so that its blocks are cached once.
if /usr/lib/kuberoot/loop-direct-io /dev/loop0 >/dev/console 2>&1; then
  echo 1 >/proc/sys/vm/drop_caches
fi
'''
JOIN_BLOCK = '''join=/run/kuberoot/media/kuberoot/join.json
if /bin/busybox grep -q '"role"' "$join" 2>/dev/null; then
  # kube-wasm: join the control plane that runs in the browser tab.
  /bin/busybox mkdir -p /var/lib/kuberoot
  /bin/busybox cp "$join" /var/lib/kuberoot/membership.json
  echo RV64_KUBEWASM_JOIN >/dev/console
  # No registry is reachable: load the offline images, as the standalone probe does.
  (
    while [ ! -S /run/containerd/containerd.sock ]; do /bin/busybox sleep 5; done
    # No swap: the kubelet finds no swap controller in its own cgroup and so
    # leaves a container's swap unlimited; a container over its memory limit
    # then pages into the compressed zram swap instead of being OOM-killed.
    /bin/busybox swapoff -a
    # busybox first: it is what the first exercises run; then the others.
    for archive in @ARCHIVES@; do
      if /usr/bin/ctr -n k8s.io images import --digests "$archive" >/dev/null 2>&1; then
        echo "RV64_KUBEWASM_IMAGE ${archive##*/}"
      else
        echo "RV64_KUBEWASM_IMAGE_FAILED ${archive##*/}"
      fi
    done
    # Unpacked now: drop every layer blob, /var is a tmpfs in guest RAM and
    # so in every checkpoint.
    /usr/bin/ctr -n k8s.io content ls 2>/dev/null | /bin/busybox awk '/containerd.io.uncompressed=/ {print $1}' |
      /bin/busybox xargs -r /usr/bin/ctr -n k8s.io content rm >/dev/null 2>&1
    echo RV64_KUBEWASM_IMAGES
  ) >/dev/console 2>&1 &
else
  ''' + PROBE_LINE + '''fi
'''


KUBELET_WRAPPER = '''#!/bin/sh
# kube-wasm worker: report status and renew the node lease about every 30 s.
for arg in "$@"; do
  case "$arg" in --config=*) cfg=${arg#--config=};; esac
done
if [ -n "$cfg" ] && [ -f "$cfg" ]; then
  /bin/busybox sed -i \\
    -e 's/^nodeStatusUpdateFrequency:.*/nodeStatusUpdateFrequency: 30s/' \\
    -e 's/^nodeStatusReportFrequency:.*/nodeStatusReportFrequency: 5m/' \\
    -e 's/^nodeLeaseDurationSeconds:.*/nodeLeaseDurationSeconds: 120/' \\
    "$cfg"
  # What kept an idle kubelet at ~40 % of a hart (profiled in the guest):
  # pod cgroup listings every 2 s (kernfs readdir is slow in the emulator),
  # cAdvisor's per-container housekeeping every 10 s and the eviction
  # manager's summaries every 10 s. Without QoS and pod cgroups the
  # container's own cgroup still carries its limits, so OOM kills work as
  # before; without eviction thresholds a container over its limit is
  # OOM-killed by the kernel rather than evicted.
  if ! /bin/busybox grep -q '^cgroupsPerQOS:' "$cfg"; then
    /bin/busybox sed -i -e '/^evictionHard:/,/^[a-z]/{/^  /d}' -e 's/^evictionHard:.*/evictionHard: {}/' "$cfg"
    printf 'cgroupsPerQOS: false\\nenforceNodeAllocatable: ["none"]\\nlocalStorageCapacityIsolation: false\\n' >>"$cfg"
  fi
fi
# One P: idle Ps of a second one spin for work, which costs the emulator more
# than it gains.
export GOMAXPROCS=1
# Two dead containers per container: while a crashing container waits out
# its back-off, the pod status still names the last run as current, so
# `kubectl logs --previous` reads the run before it, which the default of one
# had already garbage-collected.
exec /usr/lib/kuberoot/kubelet "$@" --housekeeping-interval=1m --maximum-dead-containers-per-container=2
'''


CONTAINERD_WRAPPER = '''#!/bin/sh
# kube-wasm worker: pull docker.io images (trainer/web, nginx, redis…) from
# registry.lab, the site's static registry that the lab host answers.
cfg=/etc/containerd/config.toml
prev=
for arg in "$@"; do
  case "$prev" in --config|-c) cfg=$arg;; esac
  case "$arg" in --config=*) cfg=${arg#--config=};; esac
  prev=$arg
done
if [ -f "$cfg" ] && ! /bin/busybox grep -q config_path "$cfg"; then
  printf '\\n[plugins.%s.registry]\\n  config_path = "/etc/containerd/certs.d"\\n' "'io.containerd.cri.v1.images'" >>"$cfg"
fi
# Background polling the emulator cannot afford: CRI's per-container stats
# collector (every second by default) kept each pod's shim at ~12 % of the
# node's CPU, the snapshot usage scan ran every 10 s and the restart monitor
# (unused by CRI) every 10 s. Together with the kubelet they left the idle
# node ~90 % busy, and every new pod waited for CPU.
if [ -f "$cfg" ] && ! /bin/busybox grep -q stats_collect_period "$cfg"; then
  /bin/busybox sed -i \\
    -e "s/^\\[plugins.'io.containerd.cri.v1.runtime'\\]\\$/&\\n  stats_collect_period = '10m'/" \\
    -e "s/^\\[plugins.'io.containerd.cri.v1.images'\\]\\$/&\\n  stats_collect_period = 600/" "$cfg"
  printf "\\n[plugins.'io.containerd.monitor.container.v1.restart']\\n  interval = '10m'\\n" >>"$cfg"
fi
# crun instead of runc: runc is a Go program that starts three times for every
# container (create, its init, start), crun a small C one; a container
# started in ~4 s instead of ~14 s.
/bin/busybox sed -i 's#BinaryName = "/usr/bin/runc"#BinaryName = "/usr/bin/crun"#' "$cfg"
# No portmap in the pod network: no lesson uses hostPort, and it is one more
# Go program for every sandbox to start and to tear down.
tmpl=/etc/cni/kuberoot.conflist.tmpl
if [ -f "$tmpl" ] && /bin/busybox grep -q '"type": "portmap"' "$tmpl"; then
  /bin/busybox sed -i -e '/"type": "portmap"/d' -e 's/^    },$/    }/' "$tmpl"
fi
/bin/busybox mkdir -p /etc/containerd/certs.d/docker.io
# registry.lab by its address: under load the guest's DNS lookups of the
# lab host time out now and then, and a failed lookup fails the pull.
echo 'server = "http://10.0.0.1"' >/etc/containerd/certs.d/docker.io/hosts.toml
exec /usr/lib/kuberoot/containerd "$@"
'''


def sha(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def run(*args):
    subprocess.run(args, check=True)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--source', type=Path, required=True)
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--loop-direct-io', type=Path,
                   help='loop-direct-io built for linux/riscv64 (go build ./loop-direct-io); the r20 variant')
    p.add_argument('--name', default=NAME, help='medium name (default %(default)s)')
    p.add_argument('--offline-image', type=Path, action='append', default=[],
                   help='a docker-archive (tools/trainer-images/offline-image.py) imported at boot, '
                        'so that a checkpoint holds it unpacked (repeatable)')
    p.add_argument('--containerd', type=Path, required=True,
                   help='containerd built by containerd/build.sh (CONTAINERD is its SHA-256)')
    p.add_argument('--crun', type=Path, required=True,
                   help='a directory with the Alpine riscv64 packages of CRUN_APKS unpacked into it '
                        '(usr/bin/crun and its libraries in usr/lib)')
    a = p.parse_args()
    if sha(a.containerd) != CONTAINERD:
        raise SystemExit(f'{a.containerd} is not the containerd of containerd/build.sh')
    crun = a.crun / 'usr/bin/crun'
    if sha(crun) != CRUN:
        raise SystemExit(f'{crun} is not crun {CRUN_VERSION}')
    if sha(a.source) != R16:
        raise SystemExit('source is not the pinned R16 medium')
    a.out.mkdir()  # refuse to reuse an existing output directory
    root, squash, img = a.out / 'root', a.out / 'rootfs.squashfs', a.out / (a.name + '.img')

    run('mcopy', '-i', str(a.source) + FAT, '::/kuberoot/rootfs.squashfs', str(a.out / 'source.squashfs'))
    run('unsquashfs', '-processors', '2', '-q', '-d', str(root), str(a.out / 'source.squashfs'))
    (a.out / 'source.squashfs').unlink()

    wrapper = root / 'usr/sbin/kinit'
    text = wrapper.read_text()
    if text.count(PROBE_LINE) != 1 or 'kube-wasm' in text:
        raise SystemExit('unexpected stage-two wrapper')
    # busybox first, then the medium's other images and the added ones.
    images = root / 'usr/share/kuberoot/rv64-images'
    # coredns and local-path stay on the medium but are not imported: no
    # lesson runs them, and unpacked they held 150 MB of the guest's /var
    # (that is, of its RAM) in every checkpoint.
    names = ['busybox.tar']
    for extra in a.offline_image:
        if extra.name in names or not extra.name.endswith('.tar'):
            raise SystemExit(f'offline image {extra.name}: name taken or not a .tar')
        shutil.copyfile(extra, images / extra.name)
        (images / extra.name).chmod(0o644)
        layers = extra.with_name(extra.name + '.layers')
        if layers.exists():
            shutil.copyfile(layers, images / layers.name)
            (images / layers.name).chmod(0o644)
        names.append(extra.name)
    block = JOIN_BLOCK.replace('@ARCHIVES@', ' '.join(f'/usr/share/kuberoot/rv64-images/{n}' for n in names))
    text = text.replace(PROBE_LINE, (DIRECT_IO if a.loop_direct_io else '') + block)
    subprocess.run(['sh', '-n'], input=text, text=True, check=True)
    wrapper.write_text(text)

    # The worker kubelet: kinit scales its status and lease periods by the
    # emulator timescale (60: lease 2400 s, status every 10 min), which
    # makes the node look lost for minutes and a restored node silent for
    # up to ten. kube.wasm's controller-manager already allows 5 minutes,
    # so report about every 30 s. The combined binary picks its component
    # by the name it was started under, hence the link outside /usr/bin.
    kubelet = root / 'usr/bin/kubelet'
    if not kubelet.is_symlink() or os.readlink(kubelet) != 'kuberoot-control.real':
        raise SystemExit('unexpected kubelet link')
    kubelet.unlink()
    (root / 'usr/lib/kuberoot').mkdir(parents=True, exist_ok=True)
    os.symlink('/usr/bin/kuberoot-control.real', root / 'usr/lib/kuberoot/kubelet')
    if a.loop_direct_io:
        shutil.copyfile(a.loop_direct_io, root / 'usr/lib/kuberoot/loop-direct-io')
        (root / 'usr/lib/kuberoot/loop-direct-io').chmod(0o755)
    kubelet.write_text(KUBELET_WRAPPER)
    kubelet.chmod(0o755)
    subprocess.run(['sh', '-n'], input=KUBELET_WRAPPER, text=True, check=True)

    # containerd: the real binary moves next to the kubelet's, the wrapper
    # takes its place (kinit starts /usr/bin/containerd --config ...).
    containerd = root / 'usr/bin/containerd'
    if containerd.is_symlink() or not containerd.is_file() or containerd.stat().st_size < 1 << 20:
        raise SystemExit('unexpected containerd binary')
    # The real binary moves next to the kubelet's, replaced by the patched
    # build: containerd handles each runtime event within 10 s and otherwise
    # retries it with back-off, and in the emulator stopping a container under
    # load takes longer, so a deleted pod could stay Terminating for minutes
    # (containerd/0001-cri-event-timeout.patch: 2 minutes).
    containerd.unlink()
    shutil.copyfile(a.containerd, root / 'usr/lib/kuberoot/containerd')
    (root / 'usr/lib/kuberoot/containerd').chmod(0o755)
    containerd.write_text(CONTAINERD_WRAPPER)
    containerd.chmod(0o755)
    subprocess.run(['sh', '-n'], input=CONTAINERD_WRAPPER, text=True, check=True)

    # crun and the libraries it links (the root is musl, like Alpine's).
    shutil.copyfile(crun, root / 'usr/bin/crun')
    (root / 'usr/bin/crun').chmod(0o755)
    for lib in sorted((a.crun / 'usr/lib').iterdir()):
        if not lib.name.startswith(('libcap.so', 'libpsx.so', 'libseccomp.so', 'libyajl.so')):
            continue
        dst = root / 'usr/lib' / lib.name
        if dst.exists() or dst.is_symlink():
            raise SystemExit(f'{dst} already exists')
        if lib.is_symlink():
            os.symlink(os.readlink(lib), dst)
        else:
            shutil.copyfile(lib, dst)
            dst.chmod(0o755)

    # Uncompressed, like R16: the emulator reads it through 256 KiB HTTP chunks.
    run('mksquashfs', str(root), str(squash), '-noappend', '-noI', '-noD', '-noF', '-noX',
        '-processors', '2', '-quiet')
    shutil.rmtree(root)

    shutil.copyfile(a.source, img)
    fat = str(img) + FAT
    join = a.out / 'join.json'
    join.write_bytes(PLACEHOLDER + b' ' * (JOIN_BYTES - len(PLACEHOLDER)))
    # The placeholder goes first, into free space at the start of the data
    # area, so that it is contiguous; the offset is verified below anyway.
    run('mcopy', '-i', fat, str(join), '::/kuberoot/join.json')
    run('mcopy', '-o', '-i', fat, str(squash), '::/kuberoot/rootfs.squashfs')
    squash.unlink()

    data = img.read_bytes()
    offset = data.find(PLACEHOLDER)
    if offset < 0 or data.find(PLACEHOLDER, offset + 1) >= 0:
        raise SystemExit('placeholder not found exactly once')
    if data[offset:offset + JOIN_BYTES] != join.read_bytes():
        raise SystemExit('placeholder is not contiguous on the medium')
    join.unlink()

    manifest = {'url': '/rv64/' + img.name, 'bytes': img.stat().st_size, 'version': sha(img),
                'join': {'offset': offset, 'bytes': JOIN_BYTES}, 'source': R16}
    (a.out / (NAME + '.json')).write_text(json.dumps(manifest) + '\n')
    print(json.dumps(manifest))


if __name__ == '__main__':
    main()
