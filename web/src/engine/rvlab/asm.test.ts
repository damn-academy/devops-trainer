// The assembler: encodings compared with GNU as, directives, labels,
// pseudo-instructions, and the error messages with their line numbers.

import { describe, expect, it } from 'vitest';
import { assemble } from './asm';
import { disasm } from './disasm';
import { ENC_SOURCE, GNU_WORDS } from './gnu-encodings.fixture';

const words = (b: Uint8Array) => Array.from(new Int32Array(b.buffer, b.byteOffset, b.length >> 2), (w) => w >>> 0);

function ok(src: string) {
  const r = assemble(src);
  expect(r.errors.map((e) => `${e.line}: ${e.msg.en}`)).toEqual([]);
  return r;
}

function err(src: string) {
  const r = assemble(src);
  expect(r.ok).toBe(false);
  return r.errors;
}

describe('rvlab assembler', () => {
  it('encodes every instruction and pseudo-instruction as GNU as does', () => {
    const r = ok(ENC_SOURCE);
    expect(r.data.addr >>> 0).toBe(0x80001000);
    expect(words(r.text.bytes)).toEqual(GNU_WORDS);
  });

  it('disassembles what it assembled back to an equivalent line', () => {
    const r = ok(ENC_SOURCE);
    const w = words(r.text.bytes);
    for (let i = 0; i < w.length; i++) {
      const text = disasm(w[i], 0x80000000 + 4 * i);
      expect(text, `word ${i}`).not.toBeNull();
      const again = assemble(`.text\n${text!.replace(/0x8[0-9a-f]{7}/, '0x80000000')}`, { textBase: 0x80000000 + 4 * i });
      if (!/0x8[0-9a-f]{7}/.test(text!)) expect(words(again.text.bytes)[0], text!).toBe(w[i]);
    }
    expect(disasm(0)).toBeNull();
    expect(disasm(0xffffffff)).toBeNull();
  });

  it('lays out .data, strings, alignment and constants', () => {
    const r = ok(`
      .equ N, 3
      .set TWICE, N * 2
      .data
a:    .byte 1, 2, -1
      .align 2
b:    .word 0x11223344, a
c:    .half 0xbeef
s:    .string "hi\\n"
t:    .ascii "ab"
z:    .space 3, 0x7f
      .balign 8
e:    .word TWICE, 'A', 0b101, ~0
      .text
_start: la a0, b
      li a1, N + %lo(0x1801)
      ebreak`);
    const d = r.data.bytes;
    const at = (k: string) => r.symbols[k] - r.data.addr;
    expect([...d.slice(0, 3)]).toEqual([1, 2, 255]);
    expect(at('b')).toBe(4);
    expect(new DataView(d.buffer).getUint32(at('b'), true)).toBe(0x11223344);
    expect(new DataView(d.buffer).getUint32(at('b') + 4, true)).toBe(r.symbols.a >>> 0);
    expect(new DataView(d.buffer).getUint16(at('c'), true)).toBe(0xbeef);
    expect([...d.slice(at('s'), at('s') + 4)]).toEqual([104, 105, 10, 0]);
    expect([...d.slice(at('t'), at('t') + 2)]).toEqual([97, 98]);
    expect([...d.slice(at('z'), at('z') + 3)]).toEqual([0x7f, 0x7f, 0x7f]);
    expect(at('e') % 8).toBe(0);
    expect(Array.from(new Int32Array(d.buffer.slice(at('e'), at('e') + 16)))).toEqual([6, 65, 5, -1]);
    expect(r.symbols.TWICE).toBe(6);
    expect(r.entry).toBe(r.symbols._start);
    expect(disasm(words(r.text.bytes)[2])).toBe('li a1, -2044');
  });

  it('resolves numeric local labels backwards and forwards', () => {
    const r = ok(`
1:    j 1f
      nop
1:    j 1b
      j 2f
2:    j 1b`);
    const w = words(r.text.bytes);
    expect(disasm(w[0], 0)).toBe('j 0x8');
    expect(disasm(w[2], 8)).toBe('j 0x8');
    expect(disasm(w[3], 12)).toBe('j 0x10');
    expect(disasm(w[4], 16)).toBe('j 0x8');
  });

  it('sizes li by its value and keeps the size for unknown labels', () => {
    const r = ok(`li a0, 100\nli a0, 0x10000\nli a0, 0x10001\nli a0, later\nlater: ebreak`);
    expect(words(r.text.bytes).length).toBe(1 + 1 + 2 + 2 + 1);
    expect(r.lines[0x80000004]).toBe(2);
    expect(r.lines[0x8000000c]).toBe(3);
  });

  it('names the line and explains each mistake in both languages', () => {
    const cases: [string, number, RegExp, RegExp][] = [
      ['nop\nadd a0, a1', 2, /нужно 3 операнда в виде «add rd, rs1, rs2», а в строке указано 2/, /needs 3 operands in the form "add rd, rs1, rs2", and the line has 2/],
      ['addd a0, a1, a2', 1, /Команда «addd» не знакома ассемблеру/, /does not know the instruction "addd"/],
      ['addi a0, a1, 5000', 1, /Число 5000 не помещается в 12-битное поле команды addi: допустимы значения от -2048 до 2047\. Большое число загружают в регистр командой li\./, /The number 5000 does not fit into the 12-bit field of addi/],
      ['add a0, x32, a1', 1, /Регистра «x32» нет: у RISC-V 32 регистра, от x0 до x31/, /There is no register "x32"/],
      ['add a0, foo, a1', 1, /На месте «foo» команде add нужен регистр/, /needs a register in place of "foo"/],
      ['j nowhere', 1, /Метка «nowhere» нигде не определена/, /The label "nowhere" is not defined anywhere/],
      ['x: nop\nx: nop', 2, /Метка «x» уже определена в строке 1/, /already defined on line 1/],
      ['.macro m', 1, /Директива \.macro не поддерживается/, /The directive \.macro is not supported/],
      ['lw a0, 4[sp]', 1, /записывается как смещение и регистр в скобках/, /written as an offset and a register in parentheses/],
      ['.data\n.byte 1\n.text\nnop\n.data\n.byte 300', 6, /Число 300 не помещается в один байт/, /does not fit into 1 byte/],
      ['.data\n.byte 1\n.section .text\n.byte 1\nnop', 5, /не делится на 4/, /not a multiple of 4/],
      ['csrr a0, mfoo', 1, /Регистра управления \(CSR\) «mfoo» нет/, /There is no control and status register \(CSR\) "mfoo"/],
      ['slli a0, a0, 32', 1, /поле сдвига команды slli: допустимы значения от 0 до 31/, /shift amount of slli/],
      ['ret a0', 1, /У команды ret нет операндов, а в строке их 1/, /takes no operands/],
      ['li a0, 1 +', 1, /Не удалось разобрать выражение «1 \+»/, /Could not parse the expression "1 \+"/],
      ['.string hi', 1, /должна быть в двойных кавычках/, /must be in double quotes/],
      ['1: nop\nj 1f', 2, /ведёт на метку 1: ниже этой строки, а такой метки там нет/, /below this line, and there is no such label there/],
    ];
    for (const [src, line, ru, en] of cases) {
      const e = err(src);
      expect(e[0].line, src).toBe(line);
      expect(e[0].msg.ru, src).toMatch(ru);
      expect(e[0].msg.en, src).toMatch(en);
    }
  });

  it('reports a branch that cannot reach its target and suggests j', () => {
    const e = err(`beq a0, a1, far\n.space 8192\nfar: nop`);
    expect(e[0].msg.ru).toMatch(/Цель перехода «far» слишком далеко.*Для дальнего перехода используйте j или jal\./);
  });

  it('collects every error of a program, not only the first', () => {
    const e = err('foo\nadd a0\nnop\nbar');
    expect(e.map((x) => x.line)).toEqual([1, 2, 4]);
  });
});
