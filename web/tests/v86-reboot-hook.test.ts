// The reboot hook of src/engine/v86/host.ts (rebootWithKernel). A guest
// reboot must reset the CPU at once: if the CPU loop went on while the kernel
// files load, Linux would try its next reboot method in the same slice, a
// triple fault through an empty IDT, and v86 0.5.473 panics with
// "Unimplemented: #GP handler" (src/rust/cpu/cpu.rs call_interrupt_vector).

import { describe, expect, it } from 'vitest';
import { rebootWithKernel } from '../src/engine/v86/host';
import { KERNEL_ROM } from '../src/engine/v86/kernel-boot';

function bzImage(setup = 3, body = 4096): ArrayBuffer {
  const b = new Uint8Array(512 * (setup + 1) + body);
  const v = new DataView(b.buffer);
  b[0x1f1] = setup;
  v.setUint16(0x1fe, 0xaa55, true);
  v.setUint32(0x202, 0x53726448, true);
  v.setUint16(0x206, 0x20f, true);
  b[0x211] = 0x01;
  v.setUint32(0x238, 2048, true);
  return b.buffer;
}

describe('rebootWithKernel', () => {
  it('resets the CPU inside the reboot call, then boots the kernel once the files are loaded', async () => {
    const events: string[] = [];
    const cpu = {
      option_roms: [{ name: KERNEL_ROM, data: new Uint8Array(1) }, { name: 'vgabios', data: new Uint8Array(1) }],
      reboot_internal() { events.push(`reset roms=${cpu.option_roms.map((r) => r.name).join(',')}`); },
    };
    let release!: (b: ArrayBuffer) => void;
    const files = new Promise<ArrayBuffer>((res) => { release = res; });
    const emu = {
      v86: { cpu },
      stop: async () => { events.push('stop'); },
      run: async () => { events.push('run'); },
      write_memory: () => {},
    };
    rebootWithKernel(emu as never, { bzimage: 'k', cmdline: 'console=ttyS0' }, () => files);
    cpu.reboot_internal();
    // Synchronous reset without the stale kernel ROM, before anything is loaded.
    expect(events).toEqual(['reset roms=vgabios', 'stop']);
    // A second reboot request while loading resets again and waits.
    cpu.reboot_internal();
    expect(events.filter((e) => e.startsWith('reset'))).toHaveLength(2);
    release(bzImage());
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    expect(events.at(-2)).toBe('reset roms=vgabios');
    expect(events.at(-1)).toBe('run');
    expect(cpu.option_roms.map((r) => r.name)).toEqual(['vgabios', KERNEL_ROM]);
  });
});
