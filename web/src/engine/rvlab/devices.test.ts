// The devices of the memory map: UART, keyboard, GPIO with the peripherals of
// module 23, DMA, framebuffer, font ROM, the power device and the timer.

import { describe, expect, it } from 'vitest';
import { demoById } from './demos';
import { PIN, STEPPER_HALF_STEPS } from './devices';
import { frameHash, rvlabScope } from './facts';
import { Machine } from './machine';
import { framebufferRGBA } from './screen';
import { OFF, boot, runAsm, reg } from './testutil';

const gpioWrite = (m: Machine, t: number, v: number) => {
  m.setTime(t);
  m.gpio.write(m, 0, 4, v);
};

describe('rvlab devices', () => {
  it('prints on the UART and reads typed input by polling the line status', () => {
    const { m } = boot(`
      li s0, 0x10000000
1:    lbu t0, 5(s0)        # LSR bit 0: data ready
      andi t0, t0, 1
      beqz t0, 1b
      lbu t1, 0(s0)
      li t2, 10
      beq t1, t2, 2f
      addi t1, t1, 1       # shift every letter by one
      sb t1, 0(s0)
      j 1b
2:    li a7, 93
      li a0, 0
      ecall`);
    m.uart.input(m, 'HAL\n');
    m.run(10_000);
    expect(m.uart.text()).toBe('IBM');
    expect(m.halted?.reason).toBe('exit');
  });

  it('queues keys with a status register and raises the keyboard interrupt', () => {
    const { m } = boot(`
      la t0, h
      csrw mtvec, t0
      li t0, 0x0c000000
      li t1, 1
      sw t1, 44(t0)        # priority of source 11
      li t0, 0x0c002000
      li t1, 0x800
      sw t1, 0(t0)
      li t0, 0x10001000
      li t1, 1
      sw t1, 8(t0)         # keyboard interrupt on
      li t0, 0x800
      csrs mie, t0
      csrsi mstatus, 8
      li s1, 0
1:    wfi
      j 1b
h:    li t0, 0x0c200004
      lw t3, 0(t0)
      li t1, 0x10001000
2:    lw t2, 4(t1)
      andi t2, t2, 1
      beqz t2, 3f
      lw t2, 0(t1)
      add s1, s1, t2
      j 2b
3:    sw t3, 0(t0)
      li t2, 0x83          # the down arrow ends the test
      bge s1, t2, 4f
      mret
4:    ${OFF}`, { idle: 'wait' });
    m.kbd.press(m, [1, 2], 100);
    m.kbd.press(m, [0x83], 5000);
    m.run(100_000);
    expect(m.halted?.reason).toBe('exit');
    expect(reg(m, 9)).toBe(1 + 2 + 0x83);
    expect(m.counts['interrupt:11:M']).toBe(2);
  });

  it('lights the LED in proportion to the PWM duty and measures the buzzer', () => {
    const m = new Machine();
    const p = m.gpio;
    p.write(m, 0x20, 4, 1000);
    p.write(m, 0x24, 4, 250);
    p.write(m, 0x28, 4, 1 | (PIN.LED << 8));
    expect(p.brightness(100_000)).toBeCloseTo(0.25, 2);
    p.write(m, 0x20, 4, 2273);
    p.write(m, 0x24, 4, 1136);
    p.write(m, 0x28, 4, 1 | (PIN.BUZZER << 8));
    expect(p.buzzerHz()).toBeCloseTo(440, 0);
    // A tone made by toggling the pin in software: 1 kHz.
    p.write(m, 0x28, 4, 0);
    for (let k = 0; k < 10; k++) {
      gpioWrite(m, 200_000 + k * 1000, 1 << PIN.BUZZER);
      gpioWrite(m, 200_500 + k * 1000, 0);
    }
    expect(p.buzzerHz()).toBe(1000);
  });

  it('turns the stepper, misses steps that come too fast and shakes on an opposite coil', () => {
    const m = new Machine();
    const s = m.gpio.stepper;
    const coil = (k: number) => (1 << (PIN.COIL_A + k)) >>> 0;
    let t = 10_000;
    for (let k = 1; k <= 8; k++) gpioWrite(m, (t += 3000), coil(k % 4));
    expect(s.pos).toBe(16);
    expect(m.gpio.angle()).toBeCloseTo(16 * (360 / STEPPER_HALF_STEPS));
    gpioWrite(m, (t += 100), coil(1));
    expect(s.missed).toBe(1);
    expect(s.pos).toBe(16);
    gpioWrite(m, (t += 5000), coil(2));
    expect(s.stalls).toBe(1);
    gpioWrite(m, (t += 5000), coil(0) | coil(1));
    expect(s.pos).toBe(17);
  });

  it('reports the zero sensor on pin 16 only at the zero mark', () => {
    const m = new Machine();
    m.gpio.stepper.pos = 400;
    expect((m.gpio.read(m, 4) >> PIN.ZERO) & 1).toBe(1);
    m.gpio.stepper.pos = 3;
    expect((m.gpio.read(m, 4) >> PIN.ZERO) & 1).toBe(0);
  });

  it('sets the servo angle from the width of the pulse', () => {
    const m = new Machine();
    gpioWrite(m, 1000, 1 << PIN.SERVO);
    gpioWrite(m, 2500, 0);
    expect(m.gpio.servo.angle).toBe(90);
  });

  it('runs the turntable demo: finds zero, turns 90 degrees and beeps at 440 Hz', () => {
    const d = demoById('turntable')!;
    for (const start of [0, 37, 250]) {
      const { m } = boot(d.source);
      m.gpio.stepper.pos = start;
      m.run(5_000_000);
      const f = rvlabScope(m) as { gpio: { stepper: { angle: number; missed: number }; buzzerHz: number } };
      expect(m.halted?.reason).toBe('exit');
      expect(f.gpio.stepper.missed).toBe(0);
      expect(f.gpio.stepper.angle).toBeCloseTo(90, 5);
      expect(f.gpio.buzzerHz).toBeCloseTo(440, 0);
    }
  });

  it('copies memory by DMA over time and raises its interrupt when done', () => {
    const { m, r } = runAsm(`
      la t0, h
      csrw mtvec, t0
      li t0, 0x0c000000
      li t1, 1
      sw t1, 48(t0)        # priority of source 12
      li t0, 0x0c002000
      li t1, 0x1000
      sw t1, 0(t0)
      li t0, 0x800
      csrs mie, t0
      csrsi mstatus, 8
      li s0, 0x10003000
      la t1, src
      sw t1, 0(s0)
      la t1, dst
      sw t1, 4(s0)
      li t1, 64
      sw t1, 8(s0)
      li t1, 3             # start, interrupt when done
      sw t1, 12(s0)
      lw s1, 16(s0)        # busy right after the start
1:    wfi
      j 1b
h:    lw s2, 16(s0)        # done
      li t1, 2
      sw t1, 16(s0)        # acknowledge
      rdtime s3
      ${OFF}
      .data
src:  .string "Direct memory access copies while the CPU waits."
      .balign 64
dst:  .space 64`);
    expect(reg(m, 9) & 1).toBe(1);
    expect(reg(m, 18) & 2).toBe(2);
    expect(new TextDecoder().decode(new Uint8Array(new Int32Array(12).map((_, i) => m.peek(r.symbols.dst + 4 * i)!).buffer)).slice(0, 48)).toBe(
      'Direct memory access copies while the CPU waits.',
    );
    expect(m.dma.transfers).toBe(1);
    expect(m.counts['interrupt:11:M']).toBe(1);
  });

  it('draws both framebuffer modes and reads the font ROM, which cannot be written', () => {
    for (const id of ['checker', 'text']) {
      const { m } = runAsm(demoById(id)!.source);
      expect(m.halted?.reason).toBe('ebreak');
      expect(m.fbctl.frames).toBe(1);
      const img = framebufferRGBA(m)!;
      expect(img.width).toBe(id === 'checker' ? 64 : 128);
      const s = rvlabScope(m) as { fb: { lit: number; hash: string } };
      expect(s.fb.hash).toBe(frameHash(m));
      if (id === 'checker') {
        expect(s.fb.lit).toBe(2048);
        expect([...img.data.slice(0, 4)]).toEqual([0, 0, 0, 255]);
        expect([...img.data.slice(8 * 4, 8 * 4 + 4)]).toEqual([255, 255, 255, 255]);
      } else expect(s.fb.lit).toBeGreaterThan(100);
    }
    const { m } = runAsm(`li a0, 0x12000000 + 33 * 8\nlbu a1, 1(a0)\nsb a1, 0(a0)`);
    expect(reg(m, 11)).toBe(0x78); // the second row of the glyph A
    expect(m.halted).toMatchObject({ reason: 'trap', cause: 7 });
  });

  it('switches the machine off with an exit code through the power device and reads mtime', () => {
    const { m } = runAsm(`
      li t0, 0x0200bff8
      lw s0, 0(t0)
      li t0, 0x100000
      li t1, 0x3333 | (42 << 16)
      sw t1, 0(t0)`);
    expect(m.halted).toMatchObject({ reason: 'exit', code: 42 });
    expect(reg(m, 8)).toBe(2); // two instructions ran before the load
  });
});
