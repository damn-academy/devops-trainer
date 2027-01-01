#!/usr/bin/env bash
# Builds the machine profile `lab-rv` of the course «Архитектура компьютера»
# (plan §9.8) for the rv64 emulator: Alpine Linux riscv64 3.24.4 — the same
# minirootfs the engine boots (web/src/engine/rv64/verification-pins.txt) —
# with clang, lld, binutils, gdb, strace, file and xxd from Alpine's riscv64
# packages and the course examples in /root/examples, packed as a gzip'd
# newc initramfs that the engine boots with `rdinit=/init`.
#
# Runs on a Linux x86_64 build host (the workshop pod or CI), never on the
# Mac. Needs curl, tar, gzip, python3 and sha256sum, and runs as root, so
# that tar and apk keep the files' modes (setuid bits included) exactly as
# packaged; a build as another user gets other modes and another archive. No
# emulation: packages are unpacked by Alpine's static apk for x86_64 with
# `--arch riscv64 --no-scripts`, and apk checks every index and package
# against the Alpine keys of the minirootfs.
#
# Reproducible input: the minirootfs, apk.static and the kernel are pinned by
# SHA-256; the installed package set must equal lab-rv.lock (name-version),
# or the build stops. Alpine's mirror keeps only the newest build of a
# package, so when it moves on, rerun with LAB_RV_UPDATE_LOCK=1, review the
# diff of lab-rv.lock and run check.sh again.
#
# Usage: scripts/lab-rv/build.sh OUT_DIR
# Output: OUT_DIR/lab-rv.initrd (the initramfs, a gzip'd newc archive; the
# name has no .gz so that no web server or browser unpacks it on the way:
# the kernel unpacks it itself and frees the compressed copy), OUT_DIR/vmlinuz.efi (the
# kernel), OUT_DIR/lab-rv.json (files, sizes, SHA-256, packages),
# OUT_DIR/rootfs (the unpacked root, for check.sh).
set -euo pipefail
umask 022
[ "$(id -u)" = 0 ] || { echo 'lab-rv: run build.sh as root (file modes are part of the image)' >&2; exit 1; }

here=$(cd "$(dirname "$0")" && pwd)
out=${1:?usage: build.sh OUT_DIR}
mkdir -p "$out"
out=$(cd "$out" && pwd)
cache=${LAB_RV_CACHE:-$out/.cache}
mkdir -p "$cache"

ALPINE=3.24.4
MIRROR=${LAB_RV_MIRROR:-https://dl-cdn.alpinelinux.org/alpine}
MINIROOT=alpine-minirootfs-$ALPINE-riscv64.tar.gz
MINIROOT_SHA=010683db6c73b3ad1c334fc8f93f64ae748ef67ae6d69e964929aeaf8517bff3
APK_STATIC=apk-tools-static-3.0.15-r0.apk
APK_STATIC_SHA=faa51811a01dac892d233192b8e11c56795f93aa97ddf1f7642e93146e358e99
# The kuberoot Linux 6.18.62 kernel for riscv64 (release v0.3.0), the kernel line the engine is verified on.
KERNEL_URL=https://github.com/kuberoot-dev/kuberoot/releases/download/v0.3.0/edge-riscv64-vmlinuz.efi
KERNEL_SHA=ae043db68749b882876fb639ca18a3cc0eb4e91fcb1bf37580ea8a0b742b3b94
PACKAGES=(clang lld binutils gdb strace file xxd)

fetch() { # url file sha
  local f="$cache/$2"
  if [ ! -f "$f" ] || ! echo "$3  $f" | sha256sum -c --quiet - 2>/dev/null; then
    curl -fsSL --retry 3 -o "$f.part" "$1" && mv "$f.part" "$f"
  fi
  echo "$3  $f" | sha256sum -c --quiet -
}
fetch "$MIRROR/v3.24/releases/riscv64/$MINIROOT" "$MINIROOT" "$MINIROOT_SHA"
fetch "$MIRROR/v3.24/main/x86_64/$APK_STATIC" "$APK_STATIC" "$APK_STATIC_SHA"
fetch "$KERNEL_URL" vmlinuz.efi "$KERNEL_SHA"
cp "$cache/vmlinuz.efi" "$out/vmlinuz.efi"

tools="$cache/apk-static"
rm -rf "$tools" && mkdir -p "$tools"
tar -xzf "$cache/$APK_STATIC" -C "$tools" sbin/apk.static 2>/dev/null
apk="$tools/sbin/apk.static"

root="$out/rootfs"
rm -rf "$root" && mkdir -p "$root"
tar -xzf "$cache/$MINIROOT" -C "$root"
printf '%s\n' "$MIRROR/v3.24/main" "$MIRROR/v3.24/community" >"$root/etc/apk/repositories"
mkdir -p "$cache/apk"
"$apk" --root "$root" --arch riscv64 --no-scripts --no-progress --cache-dir "$cache/apk" --update-cache add "${PACKAGES[@]}" >"$out/apk.log"
# The index and package cache are not part of the machine.
rm -rf "$root/var/cache/apk"/* "$root/etc/apk/cache"
# apk's own log holds the time of the run.
: >"$root/var/log/apk.log"
# What the course does not use and the guest would carry in RAM: static C++
# and C libraries (programs link against the shared ones), the intrinsics
# headers of other architectures, and Python's test suite and GUI modules
# that gdb never loads.
rm -f "$root"/usr/lib/libc.a "$root"/usr/lib/libstdc++*.a
find "$root/usr/lib/llvm22/lib/clang" -path '*/include/*' -type f \( -name 'arm_*' -o -name 'hexagon*' -o -name 'hvx_*' -o -name 'amx*' -o -name 'avx512*' -o -name 'velintrin*' -o -name 'wasm_*' -o -name '__clang_cuda*' -o -name '__clang_hip*' -o -name 'opencl-c*' \) -delete
rm -rf "$root"/usr/lib/python3.14/test "$root"/usr/lib/python3.14/idlelib "$root"/usr/lib/python3.14/tkinter "$root"/usr/lib/python3.14/turtledemo "$root"/usr/lib/python3.14/ensurepip

"$apk" --root "$root" --arch riscv64 info -v 2>/dev/null | sort >"$out/installed.txt"
if [ "${LAB_RV_UPDATE_LOCK:-}" = 1 ]; then
  cp "$out/installed.txt" "$here/lab-rv.lock"
elif ! diff -u "$here/lab-rv.lock" "$out/installed.txt"; then
  echo "lab-rv: the installed packages differ from lab-rv.lock (the mirror moved on?); rerun with LAB_RV_UPDATE_LOCK=1 and review" >&2
  exit 1
fi

# The trainer's overlay: identity, the shell the learner gets, the examples.
mkdir -p "$root/etc/dt" "$root/root/examples"
printf '{"profile":"lab-rv","engine":"rv64","release":"v%s","arch":"riscv64"}\n' "$ALPINE" >"$root/etc/dt/image"
echo lab-rv >"$root/etc/hostname"
cp "$here/examples/"* "$root/root/examples/"
# clang links ordinary programs with the GNU toolchain's -lgcc_s; the shared
# library comes with libgcc, the link-time name with the gcc package, which
# the machine does not need otherwise.
ln -sfn libgcc_s.so.1 "$root/usr/lib/libgcc_s.so"
chmod 0755 "$root/root/examples/build-rv32.sh"
cat >"$root/etc/profile.d/lab-rv.sh" <<'EOF'
export PS1='\w # ' TERM=xterm-256color
cd /root 2>/dev/null
EOF
cat >"$root/init" <<'EOF'
#!/bin/sh
# lab-rv: the rv64 engine boots this initramfs with rdinit=/init.
mount -t devtmpfs devtmpfs /dev
mount -t proc proc /proc
mount -t sysfs sysfs /sys
mkdir -p /dev/pts /tmp && mount -t devpts devpts /dev/pts && mount -t tmpfs tmpfs /tmp
hostname -F /etc/hostname
ip link set lo up
printf '\nRV64_INIT_READY\n'
export HOME=/root
cd /root
exec /bin/sh -l
EOF
chmod 0755 "$root/init"

python3 - "$root" "$out/lab-rv.cpio" <<'PY'
# A deterministic newc archive: sorted paths, owner root, fixed times.
import os, stat, sys
from pathlib import Path
root, dest = Path(sys.argv[1]), Path(sys.argv[2])
with dest.open('wb') as f:
    size = 0
    def emit(name, mode, data, ino, nlink=1):
        global size
        enc = name.encode() + b'\0'
        head = b'070701' + ''.join(f'{v:08x}' for v in [ino, mode, 0, 0, nlink, 0, len(data), 0, 0, 0, 0, len(enc), 0]).encode() + enc
        head += b'\0' * (-(size + len(head)) % 4)
        f.write(head); size += len(head)
        f.write(data); size += len(data)
        pad = b'\0' * (-size % 4); f.write(pad); size += len(pad)
    paths = sorted(root.rglob('*'))
    # Hard links (ld and ld.bfd, for one) share an inode number; the data goes with the last name only.
    links = {}
    for p in paths:
        s = p.lstat()
        if stat.S_ISREG(s.st_mode) and s.st_nlink > 1: links.setdefault((s.st_dev, s.st_ino), []).append(p)
    ino_of = {}
    for i, p in enumerate(paths, 1):
        s = p.lstat()
        group = links.get((s.st_dev, s.st_ino)) if stat.S_ISREG(s.st_mode) else None
        if group: ino = ino_of.setdefault((s.st_dev, s.st_ino), i)
        else: ino = i
        if stat.S_ISLNK(s.st_mode): data = os.readlink(p).encode()
        elif stat.S_ISREG(s.st_mode): data = p.read_bytes() if not group or p == group[-1] else b''
        elif stat.S_ISDIR(s.st_mode): data = b''
        else: continue
        emit(str(p.relative_to(root)), s.st_mode, data, ino, len(group) if group else 2 if stat.S_ISDIR(s.st_mode) else 1)
    emit('TRAILER!!!', 0, b'', 0)
PY
# The archive is byte for byte reproducible; the gzip stream may differ
# between gzip builds, so the manifest records the archive's hash as well.
archive_sha=$(sha256sum "$out/lab-rv.cpio" | cut -d' ' -f1)
archive_bytes=$(stat -c %s "$out/lab-rv.cpio")
gzip -n -9 -c "$out/lab-rv.cpio" >"$out/lab-rv.initrd" && rm "$out/lab-rv.cpio"

python3 - "$out" "$ALPINE" "$here/lab-rv.lock" "$archive_sha" "$archive_bytes" <<'PY'
import hashlib, json, sys
from pathlib import Path
out, alpine, lock = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
def info(name):
    b = (out / name).read_bytes()
    return {'file': name, 'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()}
root = out / 'rootfs'
unpacked = sum(p.lstat().st_size for p in root.rglob('*') if p.is_file() and not p.is_symlink())
manifest = {'profile': 'lab-rv', 'engine': 'rv64', 'alpine': alpine, 'arch': 'riscv64', 'cmdline': 'earlycon=sbi console=hvc0 rdinit=/init nokaslr',
            'kernel': info('vmlinuz.efi'), 'initrd': info('lab-rv.initrd'), 'archive': {'bytes': int(sys.argv[5]), 'sha256': sys.argv[4]}, 'rootBytes': unpacked,
            'packages': lock.read_text().split()}
(out / 'lab-rv.json').write_text(json.dumps(manifest, indent=1) + '\n')
print(json.dumps({k: manifest[k] for k in ('kernel', 'initrd', 'archive', 'rootBytes')}))
PY
