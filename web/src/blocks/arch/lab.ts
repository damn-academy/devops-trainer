// The machines of the course arch in the lab contract (design/13-lab-contract.md,
// plan §9.8). A lesson names the machine it needs; the environment decides
// what runs it:
//   lab-rv     Alpine riscv64 with clang, lld, binutils, gdb, strace, file,
//              xxd and the course examples in /root/examples, one hart; runs
//              in the rv64 engine (scripts/lab-rv builds its image)
//   lab-rv-2   the same machine with two harts, for the lessons on
//              multiprocessors and memory ordering
//   lab-asm    Alpine x86 with NASM, GCC, binutils, the musl headers, GDB and
//              strace, for the v86 lab. Its image is not built yet: gdb needs
//              python3 and gcc needs musl-dev, and the builds the locked
//              v3.24 index names (python3 3.14.10-r2, musl-dev 1.2.6-r3) are
//              gone from Alpine's mirrors, so the profile waits for a renewed
//              lab-image lock (scripts/build-lab-image.mjs --update-lock),
//              which changes every lab image. Until then the browser
//              provider declines the spec with its reason.
// The dimensions of lab-rv come from the measurement in web/STATUS.md.

import { bi } from '../../core/i18n';
import type { LabSpec } from '../../core/lab-spec';

export type ArchMachine = 'lab-rv' | 'lab-rv-2' | 'lab-asm';

/** Guest RAM of lab-rv: the initramfs unpacks into memory and clang needs room to run; 1 GiB is the engine's limit. */
export const LAB_RV_MEMORY_MB = 1024;

export function archLabSpec(machine: ArchMachine, id: string = machine): LabSpec {
  if (machine === 'lab-asm') {
    return { id, machines: [{ name: 'asm', role: bi('машина с ассемблером', 'the assembly machine'), os: 'alpine', needs: { toolchain: true }, memoryMB: 256 }] };
  }
  return {
    id,
    machines: [{ name: 'rv', role: bi('машина RISC-V', 'the RISC-V machine'), os: 'alpine', arch: 'riscv64', needs: { toolchain: true }, cpus: machine === 'lab-rv-2' ? 2 : 1, memoryMB: LAB_RV_MEMORY_MB }],
  };
}
