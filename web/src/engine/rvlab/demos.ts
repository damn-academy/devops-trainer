// Demo programs that a lesson or the emulator view can start already running,
// so the learner first sees the machine at work and only then touches it:
// text on the UART, pictures on both framebuffer modes, a timer interrupt
// blinking the LED, an echo driven by the UART interrupt, two harts racing
// for a counter with and without atomics, and the turntable of module 23.
// Every demo is checked by the tests of the engine.

import type { Bi } from '../../core/i18n';
import type { MachineConfig } from './machine';

export interface Demo {
  id: string;
  title: Bi;
  /** What the demo shows, one sentence. */
  about: Bi;
  source: string;
  config?: MachineConfig;
  /** UART input the demo expects, if any. */
  input?: string;
}

const HELLO = `# Prints a line on the UART and exits.
    .equ UART, 0x10000000
    .text
_start:
    la   a0, msg
    li   t0, UART
1:  lbu  t1, 0(a0)          # next character
    beqz t1, 2f             # zero ends the string
    sb   t1, 0(t0)          # the UART sends it
    addi a0, a0, 1
    j    1b
2:  li   a0, 0
    li   a7, 93             # exit(0)
    ecall

    .data
msg: .string "Hello from RISC-V!\\n"
`;

const CHECKER = `# Fills the 64x64 one-bit screen with a checkerboard of 8x8 squares.
    .equ FBCTL, 0x10004000
    .equ FB,    0x11000000
    .text
_start:
    li   t0, FBCTL
    li   t1, 1
    sw   t1, 0(t0)          # mode 1: 64x64, one bit per pixel
    li   a0, FB
    li   a1, 0              # byte index 0..511, 8 bytes per row
loop:
    srli t2, a1, 6          # row / 8 = square row
    andi t3, a1, 7          # byte in the row = square column
    xor  t2, t2, t3
    andi t2, t2, 1
    neg  t2, t2             # 0 or 0xFFFFFFFF
    add  t4, a0, a1
    sb   t2, 0(t4)
    addi a1, a1, 1
    li   t5, 512
    blt  a1, t5, loop
    sw   zero, 8(t0)        # present the frame
    ebreak
`;

const TEXT = `# Writes RISC-V in colour on the 128x96 screen with the font ROM.
    .equ FBCTL, 0x10004000
    .equ FB,    0x11000000
    .equ FONT,  0x12000000
    .text
_start:
    li   t0, FBCTL
    li   t1, 2
    sw   t1, 0(t0)          # mode 2: 128x96, one palette index per pixel
    la   s0, msg
    li   s1, 32             # x of the first character
    li   s2, 44             # y
    li   s3, 14             # colour: yellow
next_char:
    lbu  a0, 0(s0)
    beqz a0, done
    addi a0, a0, -32
    slli a0, a0, 3
    li   t0, FONT
    add  a0, a0, t0         # the 8 rows of the glyph
    li   a1, 0              # row
row:
    lbu  a2, 0(a0)
    add  t1, s2, a1
    slli t1, t1, 7          # (y + row) * 128
    add  t1, t1, s1
    li   t0, FB
    add  t1, t1, t0         # address of the first pixel of the row
    li   a3, 0              # column
col:
    li   t2, 7
    sub  t2, t2, a3
    srl  t3, a2, t2
    andi t3, t3, 1          # bit 7 is the left pixel
    beqz t3, 1f
    add  t4, t1, a3
    sb   s3, 0(t4)
1:  addi a3, a3, 1
    li   t2, 8
    blt  a3, t2, col
    addi a0, a0, 1
    addi a1, a1, 1
    blt  a1, t2, row
    addi s1, s1, 8
    addi s0, s0, 1
    j    next_char
done:
    li   t0, FBCTL
    sw   zero, 8(t0)
    ebreak

    .data
msg: .string "RISC-V"
`;

const BLINK = `# The timer interrupts ten times a second; the handler toggles the LED.
    .equ CLINT_CMP,  0x02004000
    .equ CLINT_TIME, 0x0200bff8
    .equ GPIO,       0x10002000
    .equ PERIOD,     100000     # ticks of 1 us: 0.1 s
    .text
_start:
    la   t0, handler
    csrw mtvec, t0
    li   t0, CLINT_TIME
    lw   t1, 0(t0)
    li   t2, PERIOD
    add  t1, t1, t2
    li   t0, CLINT_CMP
    sw   zero, 4(t0)
    sw   t1, 0(t0)          # first alarm in 0.1 s
    li   t0, 0x80
    csrs mie, t0            # allow the timer interrupt
    csrsi mstatus, 8        # allow interrupts in machine mode
    li   s0, 0              # toggles so far
wait:
    wfi
    li   t0, 10
    blt  s0, t0, wait
    li   t0, 0x100000       # the power device: 0x5555 switches the machine off
    li   t1, 0x5555
    sw   t1, 0(t0)

handler:
    li   t0, GPIO
    lw   t1, 0(t0)
    xori t1, t1, 1          # pin 0 is the LED
    sw   t1, 0(t0)
    addi s0, s0, 1
    li   t0, CLINT_CMP
    lw   t1, 0(t0)
    li   t2, PERIOD
    add  t1, t1, t2
    sw   t1, 0(t0)          # next alarm
    mret
`;

const ECHO = `# Echoes what arrives on the UART in capitals; the UART interrupt wakes the hart.
    .equ UART,  0x10000000
    .equ PLIC,  0x0c000000
    .text
_start:
    la   t0, handler
    csrw mtvec, t0
    li   t0, PLIC
    li   t1, 1
    sw   t1, 40(t0)         # priority of source 10 (UART) = 1
    li   t1, 0x400
    li   t2, PLIC + 0x2000
    sw   t1, 0(t2)          # enable source 10 for hart 0, machine mode
    li   t0, UART
    li   t1, 1
    sb   t1, 1(t0)          # IER: interrupt when a byte arrives
    li   t0, 0x800
    csrs mie, t0            # allow external interrupts
    csrsi mstatus, 8
loop:
    wfi
    j    loop

handler:
    li   t2, PLIC + 0x200004
    lw   t3, 0(t2)          # claim the interrupt
    li   t0, UART
1:  lbu  t1, 5(t0)          # LSR: is there a byte?
    andi t1, t1, 1
    beqz t1, 3f
    lbu  a0, 0(t0)
    li   t1, 10
    beq  a0, t1, 4f         # a new line ends the demo
    li   t1, 'a'
    blt  a0, t1, 2f
    li   t1, 'z'
    bgt  a0, t1, 2f
    addi a0, a0, -32        # lower case to capital
2:  sb   a0, 0(t0)
    j    1b
3:  sw   t3, 0(t2)          # complete
    mret
4:  sb   a0, 0(t0)
    li   t0, 0x100000       # the power device: 0x5555 switches the machine off
    li   t1, 0x5555
    sw   t1, 0(t0)
`;

const counter = (atomic: boolean) => `# Two harts add 1 to a shared counter 1000 times each${atomic ? ' with amoadd.w, so no update is lost' : ' by load, add and store, so updates collide'}.
    .text
_start:
    la   a0, counter
    li   a1, 1000
1:  ${atomic ? 'li   t0, 1\n    amoadd.w zero, t0, (a0)' : 'lw   t0, 0(a0)\n    addi t0, t0, 1\n    sw   t0, 0(a0)'}
    addi a1, a1, -1
    bnez a1, 1b
    la   a2, done
    li   t0, 1
    amoadd.w zero, t0, (a2)  # this hart has finished
    csrr t1, mhartid
    bnez t1, park
2:  lw   t0, 0(a2)          # hart 0 waits for both
    li   t1, 2
    blt  t0, t1, 2b
    lw   a0, 0(a0)          # exit code: the counter
    li   a7, 93
    ecall
park:
    wfi
    j    park

    .data
counter: .word 0
done:    .word 0
`;

const TURNTABLE = `# Finds zero by the sensor, turns the stepper by 90 degrees and beeps at 440 Hz.
    .equ GPIO,  0x10002000
    .equ STEP,  2500          # ticks between full steps (the rotor needs 2000)
    .text
_start:
    li   s0, GPIO
    li   s1, 1                # index in the coil sequence: the rotor rests at coil A
find_zero:
    lw   t0, 4(s0)            # inputs
    li   t1, 0x10000          # pin 16: zero sensor
    and  t0, t0, t1
    bnez t0, turn
    jal  one_step
    j    find_zero
turn:
    li   s2, 50               # 50 full steps of 1.8 degrees = 90 degrees
1:  jal  one_step
    addi s2, s2, -1
    bnez s2, 1b
    li   t0, 2273             # 1 000 000 / 440 ticks per period
    sw   t0, 0x20(s0)
    srli t0, t0, 1
    sw   t0, 0x24(s0)         # half of the period high
    li   t0, 0x101            # enable, on pin 1 (buzzer)
    sw   t0, 0x28(s0)
    li   a0, 0
    li   a7, 93
    ecall

one_step:                     # energise the next coil A, B, C, D and wait
    la   t0, coils
    add  t0, t0, s1
    lbu  t1, 0(t0)
    slli t1, t1, 4            # coils are pins 4..7
    sw   t1, 0(s0)
    addi s1, s1, 1
    andi s1, s1, 3
    rdtime t2
    li   t3, STEP
    add  t2, t2, t3
2:  rdtime t3
    blt  t3, t2, 2b
    ret

    .data
coils: .byte 1, 2, 4, 8
`;

export const DEMOS: Demo[] = [
  { id: 'hello', title: { ru: 'Привет по UART', en: 'Hello over the UART' }, about: { ru: 'Программа посылает строку в последовательный порт байт за байтом.', en: 'The program sends a line to the serial port byte by byte.' }, source: HELLO },
  { id: 'checker', title: { ru: 'Шахматная доска', en: 'Checkerboard' }, about: { ru: 'Программа рисует шахматную доску на экране 64 × 64, где каждый пиксель — один бит.', en: 'The program draws a checkerboard on the 64 × 64 screen, where every pixel is one bit.' }, source: CHECKER },
  { id: 'text', title: { ru: 'Надпись шрифтом из ПЗУ', en: 'Text from the font ROM' }, about: { ru: 'Программа берёт буквы из ПЗУ шрифта и рисует их цветом на экране 128 × 96.', en: 'The program takes glyphs from the font ROM and draws them in colour on the 128 × 96 screen.' }, source: TEXT },
  { id: 'blink', title: { ru: 'Мигание по таймеру', en: 'Blinking on the timer' }, about: { ru: 'Таймер десять раз в секунду прерывает программу, и обработчик переключает светодиод.', en: 'The timer interrupts the program ten times a second, and the handler toggles the LED.' }, source: BLINK },
  { id: 'echo', title: { ru: 'Эхо по прерыванию UART', en: 'Echo on the UART interrupt' }, about: { ru: 'Процессор спит, пока по UART не придёт байт, и отвечает заглавными буквами.', en: 'The hart sleeps until a byte arrives on the UART and answers in capitals.' }, source: ECHO, input: 'hello, risc-v\n' },
  { id: 'race', title: { ru: 'Гонка двух ядер', en: 'Two harts racing' }, about: { ru: 'Два ядра увеличивают общий счётчик обычными командами, и часть прибавлений теряется.', en: 'Two harts increment a shared counter with ordinary instructions, and some increments are lost.' }, source: counter(false), config: { harts: 2, seed: 7 } },
  { id: 'atomic', title: { ru: 'Атомарный счётчик', en: 'Atomic counter' }, about: { ru: 'Те же два ядра прибавляют командой amoadd.w, и ни одно прибавление не теряется: счётчик доходит до 2000.', en: 'The same two harts add with amoadd.w, and no increment is lost: the counter reaches 2000.' }, source: counter(true), config: { harts: 2, seed: 7 } },
  { id: 'turntable', title: { ru: 'Поворотный стол', en: 'Turntable' }, about: { ru: 'Программа находит ноль по датчику, поворачивает шаговый двигатель на 90° и подаёт сигнал 440 Гц.', en: 'The program finds zero by the sensor, turns the stepper by 90° and sounds a 440 Hz tone.' }, source: TURNTABLE },
];

export function demoById(id: string): Demo | undefined {
  return DEMOS.find((d) => d.id === id);
}
