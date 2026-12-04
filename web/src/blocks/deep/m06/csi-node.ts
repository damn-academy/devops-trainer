// Module 6: the node side of a CSI volume, by hand, on the lab-deep machine.
// The learner plays the storage system, the CSI driver and the kubelet in
// turn: a file becomes the "disk" (CreateVolume), a loop device attaches it
// to the machine (ControllerPublishVolume), mkfs and mount put it at the
// global staging path (NodeStageVolume), a bind mount publishes it into the
// pod's volume directory (NodePublishVolume), and a container started with
// that directory sees it in its own mount namespace (module 1).
//
// The paths follow the kubelet's layout: the real staging path has a hash of
// the volume handle where this one has `vol-1`, and the real pod directory
// has the pod's UID where this one has `pod-web`.

const b64 = (s: string) => (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64'));
/** A setup line that writes a file (base64, so no quoting can break it). */
export const writeFile = (path: string, text: string, mode = '644'): string => `mkdir -p ${path.replace(/\/[^/]+$/, '')} && echo ${b64(text)} | base64 -d > ${path} && chmod ${mode} ${path}`;

export const DRIVER = 'lab.csi.k8s.io';
/** Where the lab's "storage system" keeps its disks (tmpfs: a loop device over 9p is unreliable). */
export const STORE = '/c/lab-csi';
export const IMG = `${STORE}/vol-1.img`;
export const STAGE = `/var/lib/kubelet/plugins/kubernetes.io/csi/${DRIVER}/vol-1/globalmount`;
export const POD_DIR = '/var/lib/kubelet/pods/pod-web';
export const PUB = `${POD_DIR}/volumes/kubernetes.io~csi/pvc-1/mount`;

/**
 * `lab-ctr run NAME DIR` starts a container NAME (BusyBox root copied from the
 * lab's bundle, its own mount and PID namespaces) with DIR mounted at /data,
 * the way the runtime mounts a pod volume; `lab-ctr exec NAME CMD` runs CMD
 * in it; `lab-ctr pid NAME` prints its PID 1 as the host sees it; `lab-ctr
 * stop NAME` ends it.
 */
export const LAB_CTR = `#!/bin/sh
# lab-ctr: a minimal container runtime for the storage lessons.
set -u
cmd=\${1:-}; name=\${2:-}
run=/run/lab-ctr; mkdir -p $run
root=/c/ctr/$name
pidof_ctr() { cat $run/$name.pid 2>/dev/null; }
case "$cmd" in
run)
  dir=\${3:?usage: lab-ctr run NAME HOSTDIR}
  [ -d "$dir" ] || { echo "lab-ctr: $dir: no such directory" >&2; exit 1; }
  p=$(pidof_ctr); if [ -n "$p" ] && kill -0 "$p" 2>/dev/null; then echo "lab-ctr: $name is already running (pid $p)" >&2; exit 1; fi
  rm -rf $root; mkdir -p /c/ctr; cp -a /lab/bundle/rootfs $root; mkdir -p $root/data
  mkdir -p $root/proc
  unshare --mount --pid --fork --propagation private sh -c "mount --bind '$dir' '$root/data' && mount -t proc proc '$root/proc' && exec chroot '$root' sleep 31536000" &
  u=$!
  for i in 1 2 3 4 5 6 7 8 9 10; do c=$(pgrep -P $u); [ -n "$c" ] && break; sleep 0.2; done
  [ -n "$c" ] || { echo "lab-ctr: $name did not start" >&2; exit 1; }
  echo $c > $run/$name.pid
  echo "container $name started, pid $c, $dir mounted at /data" ;;
exec)
  shift 2; p=$(pidof_ctr); [ -n "$p" ] || { echo "lab-ctr: no container $name" >&2; exit 1; }
  nsenter -t $p -m -p -r -w sh -c "$*" ;;
pid)
  pidof_ctr ;;
stop)
  p=$(pidof_ctr); [ -n "$p" ] && kill -9 $p 2>/dev/null
  for i in 1 2 3 4 5 6 7 8 9 10; do kill -0 "$p" 2>/dev/null || break; sleep 0.2; done
  rm -f $run/$name.pid; echo "container $name stopped" ;;
*)
  echo "usage: lab-ctr run NAME HOSTDIR | exec NAME CMD | pid NAME | stop NAME" >&2; exit 2 ;;
esac
`;

/** The node as the kubelet leaves it before a CSI volume arrives: its directories, the loop and ext4 modules, the runtime. */
export const CSI_SETUP: string[] = [
  'modprobe loop 2>/dev/null; modprobe ext4 2>/dev/null; true',
  `mkdir -p ${STORE} ${STAGE} ${PUB}`,
  writeFile('/usr/local/bin/lab-ctr', LAB_CTR, '755'),
];

/**
 * The state of the volume on the node, one tagged line each: the disk file's
 * size, the loop device holding it, what is mounted at the staging and the
 * publish paths, the file the container wrote, and what the container sees
 * at /data (from its mountinfo, where mount points are relative to its root).
 */
export const CSI_STATE = [
  `echo "@img $(stat -c %s ${IMG} 2>/dev/null)"`,
  `echo "@loop $(losetup -j ${IMG} 2>/dev/null | cut -d: -f1 | head -1 | sed 's#^/dev/loop/#/dev/loop#')"`,
  `echo "@stage $(findmnt -n -o SOURCE,FSTYPE --mountpoint ${STAGE} 2>/dev/null | head -1)"`,
  `echo "@pub $(findmnt -n -o SOURCE,FSTYPE --mountpoint ${PUB} 2>/dev/null | head -1)"`,
  `echo "@file $(cat ${STAGE}/orders.txt 2>/dev/null | head -1)"`,
  `p=$(cat /run/lab-ctr/web.pid 2>/dev/null); if [ -n "$p" ] && kill -0 "$p" 2>/dev/null; then echo "@ctr $(sed -n 's|^[0-9]* [0-9]* [0-9:]* [^ ]* /data [^-]*- \\([^ ]*\\) \\([^ ]*\\).*|\\1 \\2|p' /proc/$p/mountinfo | head -1)"; else echo "@ctr"; fi`,
].join('\n');
