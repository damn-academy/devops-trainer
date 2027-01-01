// The memory map of the rvlab machine. It follows the QEMU `virt` board for
// the devices that board has (the test finisher, CLINT, PLIC, the 16550 UART,
// RAM at 0x8000_0000), so a program written for rvlab also runs on QEMU, and
// places the course's own devices in the free space after the UART. The
// README of the engine documents every register; it is the course reference.

export const MAP = {
  /** The power device (SiFive test finisher): 0x5555 stops the machine, 0x3333 | code << 16 stops it with an exit code. */
  POWER: 0x0010_0000,
  /** The timer and software interrupts of every hart (CLINT). */
  CLINT: 0x0200_0000,
  /** The interrupt controller of external devices (PLIC subset). */
  PLIC: 0x0c00_0000,
  /** The serial port (16550 subset). */
  UART: 0x1000_0000,
  KBD: 0x1000_1000,
  GPIO: 0x1000_2000,
  DMA: 0x1000_3000,
  /** Framebuffer control: mode, palette. */
  FBCTL: 0x1000_4000,
  /** Framebuffer pixels. */
  FB: 0x1100_0000,
  /** The 8×8 font ROM: 96 characters from 0x20 to 0x7F, 8 bytes each, top row first, bit 7 is the left pixel. */
  FONT: 0x1200_0000,
  RAM: 0x8000_0000,
} as const;

/** Interrupt source numbers at the PLIC (as on QEMU virt for the UART). */
export const IRQ = { UART: 10, KBD: 11, DMA: 12, GPIO: 13 } as const;

/** Model time: one timer tick is one microsecond, and a hart executes one instruction per tick. */
export const TICKS_PER_SECOND = 1_000_000;
