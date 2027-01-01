#!/bin/sh
# Compile hello-rv32.c for RV32I with clang and link it with lld into a
# 32-bit ELF, then show what came out.
set -e
cd "$(dirname "$0")"
clang --target=riscv32 -march=rv32i -mabi=ilp32 -ffreestanding -nostdlib -O2 \
      -fuse-ld=lld -Wl,-T,link-rv32.ld hello-rv32.c -o hello-rv32.elf
file hello-rv32.elf
readelf -h hello-rv32.elf | grep -E 'Class|Machine|Entry'
objdump -d hello-rv32.elf
