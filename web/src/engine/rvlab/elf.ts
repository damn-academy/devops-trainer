// A loader of ELF32 RISC-V executables, such as the programs clang builds in
// the lab-rv profile and the riscv-tests suites: the PT_LOAD segments go to
// their physical addresses, the rest of each segment up to its memory size is
// zeroed, and the symbol table is returned so that a check or a test can find
// `tohost`, `main` or a result buffer by name.

import type { Bi } from '../../core/i18n';
import type { Machine } from './machine';

export interface ElfImage {
  entry: number;
  segments: { addr: number; data: Uint8Array; memsz: number }[];
  symbols: Record<string, number>;
}

export class ElfError extends Error {
  constructor(public text: Bi) {
    super(text.en);
  }
}

export function parseElf(bytes: Uint8Array): ElfImage {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const fail = (ru: string, en: string): never => {
    throw new ElfError({ ru, en });
  };
  if (bytes.length < 52 || dv.getUint32(0) !== 0x7f454c46) fail('Это не файл ELF: в начале нет подписи 0x7F «ELF».', 'This is not an ELF file: it does not start with the signature 0x7F "ELF".');
  if (bytes[4] !== 1) fail('Это 64-разрядный ELF, а машина rvlab исполняет только 32-разрядные программы RV32.', 'This is a 64-bit ELF, and the rvlab machine runs only 32-bit RV32 programs.');
  if (bytes[5] !== 1) fail('Байты в этом ELF записаны от старшего к младшему, а RISC-V хранит их от младшего к старшему.', 'This ELF is big-endian, and RISC-V is little-endian.');
  const u16 = (o: number) => dv.getUint16(o, true);
  const u32 = (o: number) => dv.getUint32(o, true);
  if (u16(18) !== 243) fail(`Этот ELF собран для другой архитектуры (машина номер ${u16(18)}), а не для RISC-V.`, `This ELF is built for another architecture (machine ${u16(18)}), not for RISC-V.`);
  const type = u16(16);
  if (type !== 2) fail('Это не исполняемый файл ELF: загрузить можно только готовую программу после компоновки.', 'This ELF is not an executable: only a linked program can be loaded.');
  const entry = u32(24);
  const phoff = u32(28);
  const shoff = u32(32);
  const phentsize = u16(42);
  const phnum = u16(44);
  const shentsize = u16(46);
  const shnum = u16(48);
  const segments: ElfImage['segments'] = [];
  for (let i = 0; i < phnum; i++) {
    const o = phoff + i * phentsize;
    if (u32(o) !== 1) continue;
    const off = u32(o + 4);
    const paddr = u32(o + 12);
    const filesz = u32(o + 16);
    const memsz = u32(o + 20);
    if (off + filesz > bytes.length) fail('Файл ELF обрезан: сегмент программы выходит за конец файла.', 'The ELF file is truncated: a program segment runs past the end of the file.');
    segments.push({ addr: paddr, data: bytes.subarray(off, off + filesz), memsz });
  }
  const symbols: Record<string, number> = {};
  for (let i = 0; i < shnum; i++) {
    const o = shoff + i * shentsize;
    if (u32(o + 4) !== 2) continue;
    const off = u32(o + 16);
    const size = u32(o + 20);
    const strtab = shoff + u32(o + 24) * shentsize;
    const stroff = u32(strtab + 16);
    for (let p = off; p + 16 <= off + size; p += 16) {
      let n = stroff + u32(p);
      let name = '';
      while (n < bytes.length && bytes[n]) name += String.fromCharCode(bytes[n++]);
      if (name && !(name in symbols)) symbols[name] = u32(p + 4);
    }
  }
  return { entry, segments, symbols };
}

/** Loads an ELF executable into the machine and points every hart at its entry. */
export function loadElf(m: Machine, bytes: Uint8Array): ElfImage {
  const img = parseElf(bytes);
  for (const s of img.segments) {
    const full = new Uint8Array(s.memsz);
    full.set(s.data);
    try {
      m.loadBytes(s.addr, full);
    } catch {
      throw new ElfError({
        ru: `Сегмент программы по адресу 0x${(s.addr >>> 0).toString(16)} длиной ${s.memsz} байт не помещается в память машины.`,
        en: `The program segment at 0x${(s.addr >>> 0).toString(16)}, ${s.memsz} bytes long, does not fit into the machine's memory.`,
      });
    }
  }
  m.setEntry(img.entry);
  return img;
}
