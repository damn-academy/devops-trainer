// The ELF loader with a program built by GCC, and its errors.

import { describe, expect, it } from 'vitest';
import { ElfError, loadElf, parseElf } from './elf';
import { FIB_ELF_BASE64 } from './elf.fixture';
import { Machine } from './machine';

const fib = () => Uint8Array.from(atob(FIB_ELF_BASE64), (c) => c.charCodeAt(0));

describe('rvlab ELF loader', () => {
  it('loads a C program, runs it and finds its symbols', () => {
    const m = new Machine();
    const img = loadElf(m, fib());
    expect(img.entry >>> 0).toBe(0x80000000);
    expect(img.symbols.main >>> 0).toBeGreaterThan(0x80000000);
    m.run(10_000_000);
    expect(m.halted).toMatchObject({ reason: 'exit', code: 6765 % 256 });
    expect(m.peek(img.symbols.result)).toBe(6765);
    expect(m.uart.text()).toBe('fib(20) computed\n');
  });

  it('explains files it cannot load', () => {
    const bad = (b: Uint8Array) => {
      try {
        parseElf(b);
      } catch (e) {
        return (e as ElfError).text;
      }
      throw new Error('parsed');
    };
    expect(bad(new TextEncoder().encode('#!/bin/sh\necho hi\n'.padEnd(64))).ru).toMatch(/Это не файл ELF/);
    const b64 = fib();
    b64[4] = 2;
    expect(bad(b64).en).toMatch(/64-bit ELF/);
    const other = fib();
    other[18] = 62;
    expect(bad(other).ru).toMatch(/для другой архитектуры \(машина номер 62\)/);
    const moved = fib();
    const dv = new DataView(moved.buffer);
    let ph = dv.getUint32(28, true);
    while (dv.getUint32(ph, true) !== 1) ph += dv.getUint16(42, true);
    dv.setUint32(ph + 12, 0x40000000, true);
    try {
      loadElf(new Machine(), moved);
      throw new Error('loaded');
    } catch (e) {
      expect((e as ElfError).text.ru).toMatch(/^Сегмент программы по адресу 0x40000000 длиной \d+ байт не помещается в память машины\.$/);
    }
  });
});
