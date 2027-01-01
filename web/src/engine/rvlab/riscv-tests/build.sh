#!/usr/bin/env bash
# Builds the riscv-tests suites rv32ui, rv32um, rv32ua, rv32mi and rv32si in
# the physical-memory environment `p`, and the user-level suites also in the
# virtual-memory environment `v`, for the rvlab fidelity test.
#
#   build.sh <out-dir> [riscv-tests checkout]
#
# Without a checkout the script clones riscv-tests at the pinned commit.
# The compiler is riscv64-unknown-elf-gcc (Debian/Ubuntu package
# gcc-riscv64-unknown-elf) unless RISCV_PREFIX names another prefix.
set -euo pipefail
REV=3df703cd52d5f0d8224e3c50bf03c6cb70efff98
OUT=$(mkdir -p "$1" && cd "$1" && pwd)
SRC=${2:-}
PREFIX=${RISCV_PREFIX:-riscv64-unknown-elf-}
# The `v` environment includes <string.h>; the headers of picolibc (package
# picolibc-riscv64-unknown-elf) are enough, nothing is linked from it.
LIBC_INC=${RISCV_LIBC_INCLUDE:-/usr/lib/picolibc/riscv64-unknown-elf/include}
if [[ -z $SRC ]]; then
  SRC=$OUT/src
  if [[ ! -d $SRC/.git ]]; then
    git clone -q https://github.com/riscv-software-src/riscv-tests.git "$SRC"
  fi
  git -C "$SRC" checkout -q "$REV"
  git -C "$SRC" submodule update -q --init env
fi
cd "$SRC/isa"
n=0
for suite in rv32ui rv32um rv32ua rv32mi rv32si; do
  # The list of tests is the variable <suite>_sc_tests of the suite's Makefrag.
  tests=$(awk -v v="${suite}_sc_tests" '$1 == v { on = 1; next } on && /^[[:space:]]*$/ { exit } on { gsub(/\\/, ""); printf "%s ", $0 }' "$suite/Makefrag")
  march=rv32ima_zicsr_zifencei
  for t in $tests; do
    "${PREFIX}gcc" -march=$march -mabi=ilp32 -static -mcmodel=medany -fvisibility=hidden -nostdlib -nostartfiles -Wl,--no-warn-rwx-segments \
      -I../env/p -Imacros/scalar -T../env/p/link.ld "$suite/$t.S" -o "$OUT/$suite-p-$t"
    n=$((n + 1))
    # The virtual-memory environment `v` runs the user-level suites under a
    # small supervisor with Sv32 page tables and demand paging.
    if [[ $suite == rv32u[ima] ]]; then
      entropy=$(echo "$suite-v-$t" | md5sum | cut -c 1-7)
      # vm.c names one F instruction as data (to recognise FP tests), so the
      # assembler must accept F; the tests themselves use none.
      "${PREFIX}gcc" -march=rv32imaf_zicsr_zifencei -mabi=ilp32 -static -mcmodel=medany -fvisibility=hidden -nostdlib -nostartfiles -Wl,--no-warn-rwx-segments \
        -DENTROPY=0x$entropy -std=gnu99 -O2 -isystem "$LIBC_INC" -I../env/v -Imacros/scalar -T../env/v/link.ld \
        ../env/v/entry.S ../env/v/*.c "$suite/$t.S" -o "$OUT/$suite-v-$t"
      n=$((n + 1))
    fi
  done
done
echo "built $n tests into $OUT (riscv-tests $(git -C "$SRC" rev-parse --short HEAD))"
