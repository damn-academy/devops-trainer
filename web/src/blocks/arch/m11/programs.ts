// The hidden test programs of the processor check (plan §6, module 11):
// small programs in the spirit of rv32ui from riscv-tests (BSD licence),
// rewritten for the course subset of RV32I. Each one exercises one group of
// instructions with the edge values where a datapath usually breaks (the top
// bit, −1, shifts by 0 and 31, signed and unsigned comparisons, negative
// offsets, bytes with the top bit set) and stops with `ebreak`. The check
// compares every instruction with the rvlab reference, so a program does not
// need to check its own results: a wrong value shows up at the instruction
// that produced it. `.data` starts at 0x1000.

import { bi } from '../../../core/i18n';
import type { CosimProgram } from '../../../engine/logic/spec';

const p = (id: string, ru: string, en: string, source: string): CosimProgram => ({ id, name: bi(ru, en), source });

export const P_ARITH = p('arith', 'Сложение и вычитание', 'Addition and subtraction', `
  addi x1, x0, 5
  addi x2, x0, -3
  add  x3, x1, x2
  sub  x4, x1, x2
  sub  x5, x2, x1
  li   x6, 0x7fffffff
  addi x7, x6, 1
  add  x8, x6, x6
  li   x9, 0x80000000
  sub  x10, x0, x9
  addi x11, x9, -1
  addi x12, x0, 2047
  addi x13, x0, -2048
  add  x14, x12, x13
  sub  x15, x13, x12
  add  x0, x1, x1
  addi x16, x0, 0
  add  x17, x16, x0
  li   x31, 0x12345678
  li   x30, 0xfedcba98
  add  x29, x31, x30
  sub  x28, x31, x30
  ebreak
`);

export const P_LOGIC = p('logic', 'Логические операции', 'Logic operations', `
  li   x1, 0xff00ff00
  li   x2, 0x0f0f0f0f
  and  x3, x1, x2
  or   x4, x1, x2
  xor  x5, x1, x2
  andi x6, x1, 0x7f0
  ori  x7, x2, -16
  xori x8, x1, -1
  xori x9, x2, 0x555
  andi x10, x2, -1
  ori  x11, x0, 0
  li   x12, -1
  xor  x13, x12, x1
  and  x14, x12, x12
  ebreak
`);

export const P_SHIFT = p('shift', 'Сдвиги', 'Shifts', `
  li   x1, 0x80000001
  slli x2, x1, 1
  slli x3, x1, 31
  slli x4, x1, 0
  srli x5, x1, 1
  srli x6, x1, 31
  srai x7, x1, 1
  srai x8, x1, 31
  srai x9, x1, 0
  addi x10, x0, 33
  sll  x11, x1, x10
  srl  x12, x1, x10
  sra  x13, x1, x10
  li   x14, 0x7ffffff0
  addi x15, x0, 4
  sra  x16, x14, x15
  srl  x17, x14, x15
  addi x18, x0, -1
  sll  x19, x18, x18
  srl  x20, x18, x18
  sra  x21, x18, x18
  ebreak
`);

export const P_COMPARE = p('compare', 'Сравнения slt и sltu', 'Comparisons slt and sltu', `
  addi x1, x0, -1
  addi x2, x0, 1
  slt  x3, x1, x2
  sltu x4, x1, x2
  slt  x5, x2, x1
  sltu x6, x2, x1
  slt  x7, x1, x1
  li   x8, 0x80000000
  li   x9, 0x7fffffff
  slt  x10, x8, x9
  sltu x11, x8, x9
  slti x12, x1, 0
  sltiu x13, x1, -1
  sltiu x14, x0, 1
  slti x15, x2, -2048
  sltiu x16, x2, -2048
  slti x17, x9, 2047
  ebreak
`);

export const P_UPPER = p('upper', 'Константы lui и auipc', 'Constants lui and auipc', `
  lui   x1, 0x12345
  lui   x2, 0xfffff
  lui   x3, 0
  auipc x4, 0
  auipc x5, 1
  auipc x6, 0xfffff
  addi  x7, x1, 0x678
  addi  x8, x2, -1
  ebreak
`);

export const P_MEMWORD = p('mem-word', 'Слова в памяти', 'Words in memory', `
  la   x10, buf
  li   x1, 0x11223344
  sw   x1, 0(x10)
  addi x2, x0, -7
  sw   x2, 4(x10)
  lw   x3, 0(x10)
  lw   x4, 4(x10)
  add  x5, x3, x4
  sw   x5, 12(x10)
  addi x11, x10, 16
  sw   x3, -4(x11)
  lw   x6, -8(x11)
  lw   x7, 12(x10)
  sw   x0, 8(x10)
  lw   x8, 8(x10)
  ebreak
  .data
buf: .word 0, 0, 0x5a5a5a5a, 0
`);

export const P_MEMBYTE = p('mem-byte', 'Байты в памяти', 'Bytes in memory', `
  la   x10, bytes
  lb   x1, 0(x10)
  lbu  x2, 0(x10)
  lb   x3, 1(x10)
  lbu  x4, 1(x10)
  lb   x5, 2(x10)
  lbu  x6, 3(x10)
  addi x7, x0, -1
  sb   x7, 4(x10)
  addi x8, x0, 0x7f
  sb   x8, 5(x10)
  li   x9, 0x12345680
  sb   x9, 6(x10)
  lw   x11, 4(x10)
  lb   x12, 6(x10)
  lbu  x13, 6(x10)
  sb   x0, 7(x10)
  lw   x14, 4(x10)
  ebreak
  .data
bytes: .byte 0x80, 0xff, 0x7f, 0x01
       .word 0xaaaaaaaa
`);

export const P_BRANCH = p('branch', 'Условные переходы', 'Conditional branches', `
  addi x1, x0, -1
  addi x2, x0, 1
  addi x20, x0, 0
  beq  x1, x1, 1f
  addi x20, x20, 1
1: bne  x1, x1, 2f
  addi x20, x20, 2
2: blt  x1, x2, 3f
  addi x20, x20, 4
3: bltu x1, x2, 4f
  addi x20, x20, 8
4: bge  x1, x2, 5f
  addi x20, x20, 16
5: bgeu x1, x2, 6f
  addi x20, x20, 32
6: beq  x1, x2, 7f
  addi x20, x20, 64
7: bne  x1, x2, 8f
  addi x20, x20, 128
8: bge  x2, x2, 9f
  addi x20, x20, 256
9: blt  x2, x2, 10f
  addi x20, x20, 512
10: bgeu x0, x0, 11f
  addi x20, x20, 1024
11: addi x3, x0, 3
12: addi x3, x3, -1
  bne  x3, x0, 12b
  addi x21, x3, 7
  ebreak
`);

export const P_JUMP = p('jump', 'Переходы jal и jalr', 'Jumps jal and jalr', `
  addi x10, x0, 5
  jal  x1, double
  add  x11, x10, x0
  jal  x1, double
  add  x12, x10, x0
  la   x5, target
  addi x5, x5, 1
  jalr x6, 0(x5)
  addi x13, x0, 99
target:
  addi x14, x0, 7
  jal  x0, over
  addi x15, x0, 1
over:
  addi x16, x0, 2
  ebreak
double:
  add  x10, x10, x10
  jalr x0, 0(x1)
`);

export const P_SUM = p('sum', 'Цикл: сумма массива', 'A loop: the sum of an array', `
  la   x10, arr
  addi x11, x0, 8
  addi x12, x0, 0
loop:
  lw   x13, 0(x10)
  add  x12, x12, x13
  addi x10, x10, 4
  addi x11, x11, -1
  bne  x11, x0, loop
  la   x14, out
  sw   x12, 0(x14)
  lw   x15, 0(x14)
  ebreak
  .data
arr: .word 1, -2, 3, 0x7fffffff, 5, -6, 100, 0x80000000
out: .word 0
`);

export const P_FIB = p('fib', 'Числа Фибоначчи в памяти', 'Fibonacci numbers in memory', `
  la   x10, fib
  addi x1, x0, 0
  addi x2, x0, 1
  sw   x1, 0(x10)
  sw   x2, 4(x10)
  addi x3, x0, 18
  addi x10, x10, 8
next:
  lw   x4, -8(x10)
  lw   x5, -4(x10)
  add  x6, x4, x5
  sw   x6, 0(x10)
  addi x10, x10, 4
  addi x3, x3, -1
  blt  x0, x3, next
  lw   x7, -4(x10)
  ebreak
  .data
fib: .space 96
`);

export const P_SORT = p('sort', 'Сортировка байтов', 'Sorting bytes', `
  la   x10, data
  addi x11, x0, 7
outer:
  addi x12, x0, 0
  add  x13, x10, x0
inner:
  lbu  x14, 0(x13)
  lbu  x15, 1(x13)
  bgeu x15, x14, skip
  sb   x15, 0(x13)
  sb   x14, 1(x13)
skip:
  addi x13, x13, 1
  addi x12, x12, 1
  blt  x12, x11, inner
  addi x11, x11, -1
  bne  x11, x0, outer
  lw   x16, 0(x10)
  lw   x17, 4(x10)
  lb   x18, 7(x10)
  ebreak
  .data
data: .byte 200, 3, 255, 17, 128, 0, 64, 9
`);

export const P_CALL = p('call', 'Вызов с возвратом и сравнение со знаком', 'A call with a return and a signed comparison', `
  addi x10, x0, -20
  addi x11, x0, 15
  jal  x1, max
  add  x20, x10, x0
  addi x10, x0, 3
  addi x11, x0, -4
  jal  x1, max
  add  x21, x10, x0
  sltiu x22, x21, 4
  ebreak
max:
  bge  x10, x11, 1f
  add  x10, x11, x0
1: jalr x0, 0(x1)
`);

/** Half-word programs of the exam (lh, lhu): the processor has to be extended for them. */
export const P_HALF_LH = p('half-lh', 'Полуслова со знаком (lh)', 'Signed halfwords (lh)', `
  la   x10, h
  lh   x1, 0(x10)
  lh   x2, 2(x10)
  lh   x3, 4(x10)
  lw   x4, 0(x10)
  lh   x5, 6(x10)
  add  x6, x1, x2
  ebreak
  .data
h: .word 0x7fff8000, 0x00010fff
`);

export const P_HALF_LHU = p('half-lhu', 'Полуслова без знака (lhu)', 'Unsigned halfwords (lhu)', `
  la   x10, h
  lhu  x1, 0(x10)
  lhu  x2, 2(x10)
  lhu  x3, 4(x10)
  lb   x4, 1(x10)
  lhu  x5, 6(x10)
  add  x6, x1, x2
  ebreak
  .data
h: .word 0x7fff8000, 0xffff0001
`);

/** Three function tasks of module 10 with the course's own solutions (copied, not imported): the learner's processor runs a program from the previous module. */
export const P_M10 = p('m10-tasks', 'Функции из модуля 10: max, popcount, fact', 'Functions from module 10: max, popcount, fact', `
  li   sp, 0x1800
  la   a0, arr
  li   a1, 5
  call max
  mv   s1, a0
  li   a0, 0xb
  call popcount
  mv   s2, a0
  li   a0, 0xf0f0f0f0
  call popcount
  mv   s3, a0
  li   a0, 5
  call fact
  mv   s4, a0
  ebreak
max:
    lw   t0, 0(a0)
    li   t1, 1
max_loop:
    bge  t1, a1, max_end
    slli t2, t1, 2
    add  t2, a0, t2
    lw   t3, 0(t2)
    ble  t3, t0, max_skip
    mv   t0, t3
max_skip:
    addi t1, t1, 1
    j    max_loop
max_end:
    mv   a0, t0
    ret
popcount:
    li   t0, 0
pop_loop:
    beqz a0, pop_end
    andi t1, a0, 1
    add  t0, t0, t1
    srli a0, a0, 1
    j    pop_loop
pop_end:
    mv   a0, t0
    ret
fact:
    addi sp, sp, -16
    sw   ra, 12(sp)
    sw   s0, 8(sp)
    mv   s0, a0
    li   t0, 2
    blt  a0, t0, fact_one
    addi a0, a0, -1
    call fact
    mv   a1, s0
    call mul
    j    fact_ret
fact_one:
    li   a0, 1
fact_ret:
    lw   s0, 8(sp)
    lw   ra, 12(sp)
    addi sp, sp, 16
    ret
mul:
    li   t0, 0
mul_loop:
    beqz a1, mul_end
    andi t1, a1, 1
    beqz t1, mul_skip
    add  t0, t0, a0
mul_skip:
    slli a0, a0, 1
    srli a1, a1, 1
    j    mul_loop
mul_end:
    mv   a0, t0
    ret
  .data
arr: .word 3, 9, -2, 7, -5
`);

export const ALU_PROGRAMS = [P_ARITH, P_LOGIC, P_SHIFT, P_COMPARE, P_UPPER];
export const MEM_PROGRAMS = [...ALU_PROGRAMS, P_MEMWORD, P_MEMBYTE];
export const ALL_PROGRAMS = [...MEM_PROGRAMS, P_BRANCH, P_JUMP, P_SUM, P_FIB, P_SORT, P_CALL, P_M10];
