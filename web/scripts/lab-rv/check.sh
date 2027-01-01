#!/usr/bin/env bash
# Checks the toolchain of a built lab-rv root (plan §9.8) inside its own
# riscv64 userland: clang compiles a freestanding RV32I program, lld links it
# into a 32-bit ELF, file and readelf confirm the result, and the same
# toolchain runs strace, gdb and xxd. Every binary that runs is the riscv64
# build from the image, executed by qemu user-mode emulation.
#
# Two ways to run it:
#   - with binfmt_misc for riscv64 registered (CI: apt qemu-user-static), as
#     root: the commands run in `chroot ROOT`, so clang's driver starts
#     ld.lld itself, as it does on the real machine;
#   - without binfmt (the workshop pod): QEMU=/path/qemu-riscv64-static runs
#     each binary with `-L ROOT`; the driver cannot start a second riscv64
#     program there, so the link step calls ld.lld directly.
#
# Usage: scripts/lab-rv/check.sh OUT_DIR/rootfs
set -euo pipefail
root=$(cd "${1:?usage: check.sh ROOTFS}" && pwd)
work=/root/check-rv32
mkdir -p "$root$work"
cp "$root/root/examples/hello-rv32.c" "$root/root/examples/link-rv32.ld" "$root$work/"
flags='--target=riscv32 -march=rv32i -mabi=ilp32 -ffreestanding -nostdlib -O2'

if [ -z "${QEMU:-}" ]; then
  # Without the F flag the kernel looks for the interpreter inside the chroot.
  interp=$(sed -n 's/^interpreter //p' /proc/sys/fs/binfmt_misc/qemu-riscv64)
  if [ -n "$interp" ] && ! grep -q '^flags:.*F' /proc/sys/fs/binfmt_misc/qemu-riscv64; then
    mkdir -p "$root$(dirname "$interp")" && cp "$interp" "$root$interp"
  fi
  mount --bind /dev "$root/dev" && mount -t proc proc "$root/proc"
  trap 'umount "$root/proc" "$root/dev"' EXIT
  run() { echo "\$ $*"; chroot "$root" /bin/sh -c "cd $work && $*"; }
  run uname -m
  run clang --version
  run clang $flags -fuse-ld=lld -Wl,-T,link-rv32.ld hello-rv32.c -o hello-rv32.elf
  # An ordinary C program for the machine itself, linked by the driver and run.
  cp "$root/root/examples/hello.c" "$root$work/"
  run clang -O2 hello.c -o hello
  run ./hello | tee "$root$work/hello.txt"
  grep -q 'sum 1..10 = 55' "$root$work/hello.txt"
else
  run() { echo "\$ $*"; (cd "$root$work" && PATH="$root/usr/bin:$root/bin:$PATH" "$QEMU" -L "$root" "$root/usr/bin/$1" "${@:2}"); }
  echo '$ uname -m'; "$QEMU" -L "$root" "$root/bin/busybox" uname -m
  run clang --version
  run clang $flags -c hello-rv32.c -o hello-rv32.o
  run ld.lld -m elf32lriscv -T link-rv32.ld hello-rv32.o -o hello-rv32.elf
fi
run file hello-rv32.elf | tee "$root$work/file.txt"
run readelf -h hello-rv32.elf | tee "$root$work/readelf.txt"
run objdump -d hello-rv32.elf
run xxd -l 32 hello-rv32.elf
run strace -V
run gdb --version
grep -q 'ELF 32-bit LSB executable, UCB RISC-V' "$root$work/file.txt"
grep -q 'Class:.*ELF32' "$root$work/readelf.txt"
grep -q 'Machine:.*RISC-V' "$root$work/readelf.txt"
rm -rf "${root:?}$work"
echo 'lab-rv check: OK'
