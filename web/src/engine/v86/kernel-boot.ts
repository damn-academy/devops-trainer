// Direct Linux boot for a guest reboot. v86 places the kernel, the initramfs
// and the command line into guest memory only once, when the emulator is
// built (src/kernel.js of v86, 0.5.473), and registers a tiny option ROM that
// jumps into the kernel's real-mode setup code. A reboot resets the CPU and
// the devices but keeps memory as the running system left it: the kernel
// image was decompressed over, the initramfs pages were freed and reused. A
// machine that started from a saved state has no option ROM at all. So a
// guest `reboot` either starts a half-overwritten kernel and initramfs or
// nothing. This module computes the same layout as v86's loader, so the host
// can write it again on every guest reboot (host.ts).

/** Where v86's loader puts things (the Linux x86 boot protocol, a "modern bzImage" layout). */
export const REAL_MODE_ADDR = 0x80000;
export const CMDLINE_ADDR = 0x8e000;
export const KERNEL_ADDR = 0x100000;
export const INITRD_ADDR = 0x4000000;
/** The option ROM name v86 gives its kernel loader (fw_cfg genroms/). */
export const KERNEL_ROM = 'genroms/kernel.bin';

export interface LinuxBoot {
  /** Byte ranges to write into guest memory. */
  writes: { offset: number; data: Uint8Array }[];
  /** The option ROM SeaBIOS runs to enter the kernel. */
  rom: { name: string; data: Uint8Array };
}

/**
 * The memory layout and option ROM that v86's `load_kernel` produces for this
 * kernel, initramfs and command line. The kernel buffer is not modified.
 * Returns null for a file that is not a bzImage of boot protocol 2.02 or later.
 */
export function linuxBoot(bzimage: ArrayBuffer, initrd: ArrayBuffer | undefined, cmdline: string): LinuxBoot | null {
  const image = new Uint8Array(bzimage.slice(0));
  if (image.length < 0x300) return null;
  const v = new DataView(image.buffer);
  if (v.getUint16(0x1fe, true) !== 0xaa55 || v.getUint32(0x202, true) !== 0x53726448) return null; // boot flag, "HdrS"
  const protocol = v.getUint16(0x206, true);
  if (protocol < 0x202) return null;
  const setupSects = image[0x1f1] || 4;
  const cmdlineSize = protocol >= 0x206 ? v.getUint32(0x238, true) : 255;
  const cmd = new TextEncoder().encode(cmdline + '\0');
  if (cmd.length >= cmdlineSize) return null;

  image[0x210] = 0xff; // type_of_loader: undefined
  image[0x211] = (image[0x211] & ~0x60) | 0x80; // loadflags: CAN_USE_HEAP, no QUIET/KEEP_SEGMENTS
  v.setUint16(0x224, 0xde00, true); // heap_end_ptr
  v.setUint16(0x1fa, 0xffff, true); // vid_mode: normal
  v.setUint32(0x228, CMDLINE_ADDR, true); // cmd_line_ptr
  v.setUint32(0x218, initrd ? INITRD_ADDR : 0, true); // ramdisk_image
  v.setUint32(0x21c, initrd ? initrd.byteLength : 0, true); // ramdisk_size

  const protStart = 512 * (setupSects + 1);
  const writes: LinuxBoot['writes'] = [
    { offset: CMDLINE_ADDR, data: cmd },
    { offset: REAL_MODE_ADDR, data: image.subarray(0, protStart) },
    { offset: KERNEL_ADDR, data: image.subarray(protStart) },
  ];
  if (initrd) writes.push({ offset: INITRD_ADDR, data: new Uint8Array(initrd) });

  // cli; ds=es=fs=gs=ss=0x8000; sp=0xe000; jmp 0x8020:0 (the setup code after the boot sector)
  const code = [0xfa, 0xb8, 0x00, 0x80, 0x8e, 0xc0, 0x8e, 0xd8, 0x8e, 0xe0, 0x8e, 0xe8, 0x8e, 0xd0, 0xbc, 0x00, 0xe0, 0xea, 0x00, 0x00, 0x20, 0x80];
  const rom = new Uint8Array(512);
  rom[0] = 0x55;
  rom[1] = 0xaa;
  rom[2] = 1; // size in 512-byte blocks
  rom.set(code, 3);
  let sum = 0;
  for (const b of rom) sum += b;
  rom[3 + code.length] = -sum & 0xff; // the bytes of an option ROM add up to zero
  return { writes, rom: { name: KERNEL_ROM, data: rom } };
}
