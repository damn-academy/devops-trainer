#!/bin/sh
# Prepares the containers machine (profile lab-deep) on every boot, before the
# boot snapshot is taken: cgroup v2 with its controllers, tmpfs for /c and
# /run, a shared root like systemd leaves it, and the image layers in /lab.
# Idempotent: running it again changes nothing.
set -u

# cgroup v2 at /sys/fs/cgroup, with the controllers handed to child groups.
if ! grep -q '^[^ ]* /sys/fs/cgroup cgroup2 ' /proc/mounts; then
  mkdir -p /sys/fs/cgroup
  mount -t cgroup2 -o nsdelegate cgroup2 /sys/fs/cgroup
fi
for c in cpu memory pids io; do
  grep -qw "$c" /sys/fs/cgroup/cgroup.controllers && echo "+$c" > /sys/fs/cgroup/cgroup.subtree_control
done

# The root is 9p, which overlayfs cannot write to: upper and work directories
# live on tmpfs at /c, persistent namespaces under /run.
mountpoint -q /run || mount -t tmpfs -o mode=755,nosuid,nodev tmpfs /run
mountpoint -q /c || { mkdir -p /c && mount -t tmpfs -o mode=755 tmpfs /c; }

# systemd makes the root shared at boot; the lessons show what that means.
mount --make-rshared /

# Image layers: applet links of BusyBox in the base layer, created once.
base=/lab/img/base
if [ ! -e "$base/bin/sh" ]; then
  chroot "$base" /bin/busybox --install -s
  ln -sf /bin/busybox-extras "$base/usr/sbin/httpd"
fi
# The bundle for `runc spec`: a copy of the base layer as its root.
if [ ! -e /lab/bundle/rootfs/bin/sh ]; then
  mkdir -p /lab/bundle/rootfs
  cp -a "$base/." /lab/bundle/rootfs/
fi
exit 0
