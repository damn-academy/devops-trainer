// Machine profiles of the rv64 engine: an initramfs with the kernel it boots
// and the machine's size. The image files are built by their scripts and
// served from /rv64/ (public/rv64 is not in git).
//   lab-rv     course «Архитектура компьютера»: Alpine riscv64 3.24.4 with
//              clang, lld, binutils, gdb, strace, file, xxd and the course
//              examples (web/scripts/lab-rv/build.sh), one hart
//   lab-rv-2   the same image with two harts
// One hart boots in the single-hart machine (machine.ts); two or four harts
// boot in the SMP workers (smp-cpu.worker.ts), which also take snapshots.
// 1 GiB is the most guest RAM either engine gives; the image unpacks into
// about 300 MB of it.

import type { LabSpecMachine } from '../../core/lab-spec';

export interface Rv64Profile {
  id: 'lab-rv' | 'lab-rv-2';
  kernel: string;
  initrd: string;
  harts: number;
  memoryMB: number;
  cmdline: string;
  /** The line the profile's shell prints as its prompt. */
  prompt: string;
}

const base = { kernel: '/rv64/vmlinuz.efi', initrd: '/rv64/lab-rv.initrd', memoryMB: 1024, cmdline: 'earlycon=sbi console=hvc0 rdinit=/init nokaslr initcall_blacklist=jent_mod_init', prompt: '~ #' };

export const RV64_PROFILES: Record<Rv64Profile['id'], Rv64Profile> = {
  'lab-rv': { id: 'lab-rv', ...base, harts: 1 },
  'lab-rv-2': { id: 'lab-rv-2', ...base, harts: 2 },
};

/** The rv64 profile a riscv64 spec machine boots. */
export function rv64Profile(m: LabSpecMachine): Rv64Profile {
  if (m.arch !== 'riscv64') throw new Error(`${m.name}: not a riscv64 machine`);
  const p = (m.cpus ?? 1) > 1 ? RV64_PROFILES['lab-rv-2'] : RV64_PROFILES['lab-rv'];
  return m.memoryMB ? { ...p, memoryMB: m.memoryMB } : p;
}
