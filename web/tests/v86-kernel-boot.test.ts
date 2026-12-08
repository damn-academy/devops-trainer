// The kernel layout a guest reboot writes again (src/engine/v86/kernel-boot.ts).
// The end-to-end check, a real reboot of lab machines, is tests/v86-reboot.test.ts.

import { describe, expect, it } from 'vitest';
import { CMDLINE_ADDR, INITRD_ADDR, KERNEL_ADDR, KERNEL_ROM, linuxBoot, REAL_MODE_ADDR } from '../src/engine/v86/kernel-boot';

/** A bzImage with a boot protocol 2.15 header, `setup` sectors of setup code and a body of `body` bytes. */
function bzImage(setup = 3, body = 4096): ArrayBuffer {
  const b = new Uint8Array(512 * (setup + 1) + body);
  const v = new DataView(b.buffer);
  b[0x1f1] = setup;
  v.setUint16(0x1fe, 0xaa55, true);
  v.setUint32(0x202, 0x53726448, true);
  v.setUint16(0x206, 0x20f, true);
  b[0x211] = 0x01 | 0x20; // LOADED_HIGH, QUIET_FLAG
  v.setUint32(0x238, 2048, true);
  for (let i = 512 * (setup + 1); i < b.length; i++) b[i] = i & 0xff;
  return b.buffer;
}

describe('linuxBoot', () => {
  it('lays out the command line, the setup code, the kernel and the initramfs as v86 does', () => {
    const image = bzImage();
    const before = new Uint8Array(image.slice(0));
    const initrd = new Uint8Array([1, 2, 3, 4, 5]).buffer;
    const boot = linuxBoot(image, initrd, 'console=ttyS0 root=host9p')!;
    expect(boot).not.toBeNull();
    // The caller's buffer stays as it was: the host reuses it for the next reboot.
    expect(new Uint8Array(image)).toEqual(before);

    const at = Object.fromEntries(boot.writes.map((w) => [w.offset, w.data]));
    expect(new TextDecoder().decode(at[CMDLINE_ADDR])).toBe('console=ttyS0 root=host9p\0');
    expect(at[REAL_MODE_ADDR].length).toBe(512 * 4);
    expect(at[KERNEL_ADDR]).toEqual(before.subarray(512 * 4));
    expect([...at[INITRD_ADDR]]).toEqual([1, 2, 3, 4, 5]);

    const setup = new DataView(at[REAL_MODE_ADDR].buffer, at[REAL_MODE_ADDR].byteOffset);
    expect(setup.getUint32(0x228, true)).toBe(CMDLINE_ADDR);
    expect(setup.getUint32(0x218, true)).toBe(INITRD_ADDR);
    expect(setup.getUint32(0x21c, true)).toBe(5);
    expect(setup.getUint8(0x210)).toBe(0xff);
    expect(setup.getUint8(0x211)).toBe(0x81); // QUIET cleared, CAN_USE_HEAP set
    expect(setup.getUint16(0x224, true)).toBe(0xde00);
  });

  it('builds an option ROM that jumps into the setup code and sums to zero', () => {
    const { rom } = linuxBoot(bzImage(), undefined, '')!;
    expect(rom.name).toBe(KERNEL_ROM);
    expect(rom.data.length).toBe(512);
    expect([...rom.data.subarray(0, 3)]).toEqual([0x55, 0xaa, 1]);
    // jmp far 0x8020:0000
    expect([...rom.data.subarray(20, 25)]).toEqual([0xea, 0x00, 0x00, 0x20, 0x80]);
    expect(rom.data.reduce((s, b) => (s + b) & 0xff, 0)).toBe(0);
  });

  it('writes no initramfs when there is none, and refuses what is not a bzImage', () => {
    const boot = linuxBoot(bzImage(), undefined, 'quiet')!;
    expect(boot.writes.map((w) => w.offset)).not.toContain(INITRD_ADDR);
    const setup = boot.writes.find((w) => w.offset === REAL_MODE_ADDR)!.data;
    expect(new DataView(setup.buffer, setup.byteOffset).getUint32(0x21c, true)).toBe(0);
    expect(linuxBoot(new ArrayBuffer(4096), undefined, '')).toBeNull();
    expect(linuxBoot(bzImage(), undefined, 'x'.repeat(4096))).toBeNull();
  });
});
