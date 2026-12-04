#!/bin/sh
# Prepares the Kubernetes node (profile lab-kube) on every boot, before the
# boot snapshot is taken, and starts containerd and the kubelet in standalone
# mode: the kubelet reads pods only from /etc/kubernetes/manifests until
# `lab-api up` connects it to an API server. Idempotent: running it again
# changes nothing, so lessons call it as their first setup line.
# Proven on Alpine 3.24 x86 packages in module-02/feasibility (results.md).
set -u
# A pid file names a live process (BusyBox `kill -0 ""` succeeds, so an empty pid must not reach it).
alive() { p=$(cat "$1" 2>/dev/null); [ -n "$p" ] && kill -0 "$p" 2>/dev/null; }
NODE=node-1
LIB=/usr/libexec/dt/lab-kube

# cgroup v2 with its controllers for child groups: the kubelet (cgroupfs
# driver) creates /kubepods under the root, which may hold processes itself.
if ! grep -q '^[^ ]* /sys/fs/cgroup cgroup2 ' /proc/mounts; then
  mkdir -p /sys/fs/cgroup
  mount -t cgroup2 -o nsdelegate cgroup2 /sys/fs/cgroup
fi
for c in cpu memory pids io; do
  grep -qw "$c" /sys/fs/cgroup/cgroup.controllers && echo "+$c" > /sys/fs/cgroup/cgroup.subtree_control 2>/dev/null
done

# The root is 9p, which overlayfs cannot use: containerd's snapshots and the
# kubelet's pod directories (volume mounts, tmpfs secrets) live on tmpfs.
mountpoint -q /run || mount -t tmpfs -o mode=755,nosuid,nodev tmpfs /run
for d in /var/lib/containerd /var/lib/kubelet; do
  mkdir -p "$d"
  mountpoint -q "$d" || mount -t tmpfs -o mode=755 tmpfs "$d"
done
# The kubelet expects shared mount propagation, as systemd leaves it.
mount --make-rshared /

mkdir -p /etc/containerd /etc/cni/net.d /etc/kubernetes/manifests /var/log/pods /var/log/containers /run/containerd
# Alpine's containerd package ships its own config.toml: the lab's replaces it.
cmp -s $LIB/containerd.toml /etc/containerd/config.toml || cp $LIB/containerd.toml /etc/containerd/config.toml
[ -f /etc/cni/net.d/10-lab.conflist ] || cp $LIB/10-lab.conflist /etc/cni/net.d/10-lab.conflist
[ -f /etc/cni/net.d/99-loopback.conf ] || cp $LIB/99-loopback.conf /etc/cni/net.d/99-loopback.conf
[ -f /etc/crictl.yaml ] || cp $LIB/crictl.yaml /etc/crictl.yaml
[ -f /var/lib/kubelet/config.yaml ] || cp $LIB/kubelet.yaml /var/lib/kubelet/config.yaml

# Go programs here (kubectl, the kubelet, the API server) skip the costly
# post-quantum part of the TLS key exchange; see lab-api.
export GODEBUG=tlsmlkem=0
# kubectl keeps its discovery cache in memory, not on the slow 9p root.
printf 'export GODEBUG=tlsmlkem=0\nexport KUBECACHEDIR=/run/kubecache\n' > /etc/profile.d/lab-go.sh
# containerd and the kubelet, with the containers they start, run at a lower
# priority than etcd and the API server (see lab-api): a busy node must still
# answer kubectl within its ten-second TLS handshake.
if ! [ -S /run/containerd/containerd.sock ] || ! ctr version >/dev/null 2>&1; then
  nice -n 5 setsid containerd --config /etc/containerd/config.toml > /var/log/containerd.log 2>&1 < /dev/null &
  for i in $(seq 1 120); do ctr version >/dev/null 2>&1 && break; sleep 0.5; done
fi

# The images, built from the machine's own files (no registry, no network).
ctr -n k8s.io images ls -q 2>/dev/null | grep -q 'busybox:1.37' || $LIB/images

# The kubelet, standalone unless lab-api has connected it.
if ! alive /run/kubelet.pid; then
  $LIB/kubelet-start
fi
for i in $(seq 1 120); do wget -qO- http://127.0.0.1:10255/healthz 2>/dev/null | grep -q ok && break; sleep 0.5; done
exit 0
